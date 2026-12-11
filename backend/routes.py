from typing import Any, Dict
from flask import Blueprint, g, jsonify, request
from .auth import (
    get_authenticated_user,
    hash_password,
    is_valid_email,
    issue_session_token,
    normalize_email,
    require_auth,
    revoke_session_token,
    verify_password,
)
from .config import Config
from .db import db_session
from .executor import execute_program
from .models import (
    clear_execution_history_for_user,
    create_snippet,
    create_user,
    delete_snippet,
    get_snippet_for_user,
    get_user_by_email,
    list_execution_history_for_user,
    list_progress_for_user,
    list_snippets_for_user,
    record_execution,
    serialize_user,
    update_snippet,
    update_user_preferences,
    upsert_learning_progress,
)

api_bp = Blueprint("api", __name__, url_prefix="/api")

VALID_EXEC_LANGUAGES = {"python", "cpp", "c"}
VALID_SNIPPET_LANGUAGES = {"java", "python", "cpp", "c"}
VALID_PROGRESS_STATUSES = {"viewed", "completed"}


def _json_body() -> Dict[str, Any]:
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


@api_bp.route("/health", methods=["GET"])
def health_check():
    with db_session() as conn:
        conn.execute("SELECT 1").fetchone()
    return jsonify(
        {
            "status": "ok",
            "backend": "flask",
            "database": "sqlite",
        }
    )


# ---------------------------------------------------------------------------
# Code Execution Endpoint (/api/execute)
# ---------------------------------------------------------------------------

@api_bp.route("/execute", methods=["POST"])
def api_execute():
    body = _json_body()
    language = str(body.get("language") or "").strip().lower()
    code = body.get("code")
    stdin_text = body.get("stdin")
    mode = "trace" if body.get("mode") == "trace" else "run"
    target_ds = str(body.get("target_ds") or "general").strip()[:64]

    if language not in VALID_EXEC_LANGUAGES:
        return (
            jsonify(
                {
                    "status": "error",
                    "output": "",
                    "error": f"Unsupported backend language '{body.get('language')}'.",
                }
            ),
            400,
        )

    if not isinstance(code, str) or not code.strip():
        return (
            jsonify(
                {
                    "status": "error",
                    "output": "",
                    "error": "No code provided. Write your program in the editor before running.",
                }
            ),
            400,
        )

    if not isinstance(stdin_text, str):
        stdin_text = ""

    if len(code) > Config.MAX_CODE_CHARS or len(stdin_text) > Config.MAX_STDIN_CHARS:
        return (
            jsonify(
                {
                    "status": "error",
                    "output": "",
                    "error": "Code or stdin payload exceeds size limit.",
                }
            ),
            400,
        )

    try:
        result = execute_program(language, code, stdin_text, mode)
    except Exception as exc:
        return (
            jsonify(
                {
                    "status": "error",
                    "output": "",
                    "error": f"Execution service error: {exc}",
                }
            ),
            500,
        )

    # Record run in execution_history when user is authenticated
    user, _ = get_authenticated_user()
    if user is not None:
        try:
            record_execution(
                user["id"],
                language=language,
                target_ds=target_ds or "general",
                mode=mode,
                status=result.get("status", "error"),
                execution_ms=result.get("execution_ms", 0),
                output_preview=result.get("output", ""),
                error_message=result.get("error", ""),
            )
        except Exception:
            pass

    response_payload = dict(result)
    response_payload.pop("execution_ms", None)
    return jsonify(response_payload)


# ---------------------------------------------------------------------------
# Authentication & Workspace Preferences (/api/auth/*, /api/preferences)
# ---------------------------------------------------------------------------

@api_bp.route("/auth/register", methods=["POST"])
def api_register():
    body = _json_body()
    email = normalize_email(str(body.get("email") or ""))
    password = str(body.get("password") or "")
    raw_name = str(body.get("display_name") or "").strip()

    if not is_valid_email(email):
        return (
            jsonify({"status": "error", "error": "Please enter a valid email address."}),
            400,
        )

    if len(password) < 6 or len(password) > 128:
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "Password must be between 6 and 128 characters.",
                }
            ),
            400,
        )

    if get_user_by_email(email) is not None:
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "An account with this email already exists. Please sign in.",
                }
            ),
            409,
        )

    display_name = (raw_name or email.split("@", 1)[0])[:60]
    user = create_user(email, display_name, hash_password(password))
    token = issue_session_token(user["id"])
    return jsonify({"status": "ok", "user": user, "token": token}), 201


@api_bp.route("/auth/login", methods=["POST"])
def api_login():
    body = _json_body()
    email = normalize_email(str(body.get("email") or ""))
    password = str(body.get("password") or "")

    if not is_valid_email(email) or not password:
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "Valid email and password are required.",
                }
            ),
            400,
        )

    user_row = get_user_by_email(email)
    if user_row is None or not verify_password(password, user_row["password_hash"]):
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "Invalid email or password.",
                }
            ),
            401,
        )

    user = serialize_user(user_row)
    token = issue_session_token(user["id"])
    return jsonify({"status": "ok", "user": user, "token": token})


@api_bp.route("/auth/logout", methods=["POST"])
def api_logout():
    _, raw_token = get_authenticated_user()
    if raw_token:
        revoke_session_token(raw_token)
    return jsonify({"status": "ok"})


@api_bp.route("/auth/me", methods=["GET"])
@require_auth
def api_me():
    return jsonify({"status": "ok", "user": g.current_user})


@api_bp.route("/preferences", methods=["PATCH"])
@require_auth
def api_update_preferences():
    body = _json_body()
    vivid = body.get("vivid_ambient")
    last_algo = body.get("last_algorithm_id")
    last_target = body.get("last_practice_target")
    last_lang = body.get("last_language")
    display_name = body.get("display_name")

    if vivid is not None and not isinstance(vivid, bool):
        return jsonify({"status": "error", "error": "Invalid vivid_ambient flag."}), 400
    if last_lang is not None and last_lang not in VALID_SNIPPET_LANGUAGES:
        return jsonify({"status": "error", "error": "Invalid language preference."}), 400
    if display_name is not None:
        if not isinstance(display_name, str) or not display_name.strip():
            return jsonify({"status": "error", "error": "Display name cannot be empty."}), 400
        display_name = display_name.strip()[:60]

    updated = update_user_preferences(
        g.current_user["id"],
        vivid_ambient=vivid,
        last_algorithm_id=str(last_algo)[:80] if isinstance(last_algo, str) else None,
        last_practice_target=str(last_target)[:60] if isinstance(last_target, str) else None,
        last_language=last_lang,
        display_name=display_name,
    )
    return jsonify({"status": "ok", "user": updated})


# ---------------------------------------------------------------------------
# Saved Snippets CRUD (/api/snippets)
# ---------------------------------------------------------------------------

@api_bp.route("/snippets", methods=["GET"])
@require_auth
def api_list_snippets():
    target_ds = request.args.get("target_ds", "").strip() or None
    language = request.args.get("language", "").strip() or None
    snippets = list_snippets_for_user(
        g.current_user["id"],
        target_ds=target_ds,
        language=language,
    )
    return jsonify({"status": "ok", "snippets": snippets})


@api_bp.route("/snippets", methods=["POST"])
@require_auth
def api_create_snippet():
    body = _json_body()
    title = str(body.get("title") or "").strip()
    target_ds = str(body.get("target_ds") or "normal").strip()[:64]
    language = str(body.get("language") or "").strip().lower()
    code = body.get("code")
    stdin_text = body.get("stdin_text") if isinstance(body.get("stdin_text"), str) else ""

    if not title or len(title) > 100:
        return (
            jsonify({"status": "error", "error": "Snippet title must be 1–100 characters."}),
            400,
        )
    if language not in VALID_SNIPPET_LANGUAGES:
        return (
            jsonify({"status": "error", "error": "Unsupported snippet language."}),
            400,
        )
    if not isinstance(code, str) or not code.strip():
        return (
            jsonify({"status": "error", "error": "Snippet code cannot be empty."}),
            400,
        )
    if len(code) > Config.MAX_CODE_CHARS or len(stdin_text) > Config.MAX_STDIN_CHARS:
        return (
            jsonify({"status": "error", "error": "Snippet exceeds size limits."}),
            400,
        )

    snippet = create_snippet(
        g.current_user["id"],
        title=title,
        target_ds=target_ds or "normal",
        language=language,
        code=code,
        stdin_text=stdin_text,
    )
    return jsonify({"status": "ok", "snippet": snippet}), 201


@api_bp.route("/snippets/<int:snippet_id>", methods=["GET"])
@require_auth
def api_get_snippet(snippet_id: int):
    snippet = get_snippet_for_user(g.current_user["id"], snippet_id)
    if snippet is None:
        return jsonify({"status": "error", "error": "Snippet not found."}), 404
    return jsonify({"status": "ok", "snippet": snippet})


@api_bp.route("/snippets/<int:snippet_id>", methods=["PUT"])
@require_auth
def api_update_snippet(snippet_id: int):
    body = _json_body()
    title = body.get("title")
    target_ds = body.get("target_ds")
    language = body.get("language")
    code = body.get("code")
    stdin_text = body.get("stdin_text")

    if title is not None:
        title = str(title).strip()
        if not title or len(title) > 100:
            return (
                jsonify({"status": "error", "error": "Snippet title must be 1–100 characters."}),
                400,
            )
    if language is not None:
        language = str(language).strip().lower()
        if language not in VALID_SNIPPET_LANGUAGES:
            return jsonify({"status": "error", "error": "Unsupported snippet language."}), 400
    if code is not None:
        if not isinstance(code, str) or not code.strip() or len(code) > Config.MAX_CODE_CHARS:
            return jsonify({"status": "error", "error": "Invalid snippet code."}), 400
    if stdin_text is not None:
        if not isinstance(stdin_text, str) or len(stdin_text) > Config.MAX_STDIN_CHARS:
            return jsonify({"status": "error", "error": "Invalid stdin text."}), 400

    updated = update_snippet(
        g.current_user["id"],
        snippet_id,
        title=title,
        target_ds=str(target_ds).strip()[:64] if isinstance(target_ds, str) else None,
        language=language,
        code=code,
        stdin_text=stdin_text,
    )
    if updated is None:
        return jsonify({"status": "error", "error": "Snippet not found."}), 404
    return jsonify({"status": "ok", "snippet": updated})


@api_bp.route("/snippets/<int:snippet_id>", methods=["DELETE"])
@require_auth
def api_delete_snippet(snippet_id: int):
    deleted = delete_snippet(g.current_user["id"], snippet_id)
    if not deleted:
        return jsonify({"status": "error", "error": "Snippet not found."}), 404
    return jsonify({"status": "ok"})


# ---------------------------------------------------------------------------
# Learning Progress CRUD (/api/progress)
# ---------------------------------------------------------------------------

@api_bp.route("/progress", methods=["GET"])
@require_auth
def api_list_progress():
    items = list_progress_for_user(g.current_user["id"])
    return jsonify({"status": "ok", "progress": items})


@api_bp.route("/progress/<algorithm_id>", methods=["PUT"])
@require_auth
def api_upsert_progress(algorithm_id: str):
    clean_algo_id = algorithm_id.strip()[:80]
    if not clean_algo_id:
        return jsonify({"status": "error", "error": "Invalid algorithm_id."}), 400

    body = _json_body()
    ds_id = str(body.get("ds_id") or "arrays").strip()[:64]
    status = body.get("status")
    bookmarked = body.get("bookmarked")
    last_step_index = body.get("last_step_index")

    if status is not None and status not in VALID_PROGRESS_STATUSES:
        return jsonify({"status": "error", "error": "Invalid status value."}), 400
    if bookmarked is not None and not isinstance(bookmarked, bool):
        return jsonify({"status": "error", "error": "Invalid bookmarked flag."}), 400
    if last_step_index is not None:
        try:
            last_step_index = max(0, int(last_step_index))
        except (TypeError, ValueError):
            return jsonify({"status": "error", "error": "Invalid step index."}), 400

    item = upsert_learning_progress(
        g.current_user["id"],
        algorithm_id=clean_algo_id,
        ds_id=ds_id,
        status=status,
        bookmarked=bookmarked,
        last_step_index=last_step_index,
    )
    return jsonify({"status": "ok", "progress": item})


# ---------------------------------------------------------------------------
# Execution History (/api/history)
# ---------------------------------------------------------------------------

@api_bp.route("/history", methods=["GET"])
@require_auth
def api_list_history():
    limit = request.args.get("limit", "25")
    try:
        parsed_limit = int(limit)
    except ValueError:
        parsed_limit = 25
    items = list_execution_history_for_user(g.current_user["id"], limit=parsed_limit)
    return jsonify({"status": "ok", "history": items})


@api_bp.route("/history", methods=["POST"])
@require_auth
def api_record_history():
    body = _json_body()
    language = str(body.get("language") or "java").strip().lower()
    if language not in VALID_SNIPPET_LANGUAGES:
        return jsonify({"status": "error", "error": "Unsupported language."}), 400

    target_ds = str(body.get("target_ds") or "general").strip()[:64]
    mode = "dry-run" if body.get("mode") in ("dry-run", "trace") else "run"
    status = "completed" if body.get("status") == "completed" else "error"
    output_preview = str(body.get("output_preview") or "")
    error_message = str(body.get("error_message") or "")
    try:
        execution_ms = max(0, int(body.get("execution_ms") or 0))
    except (TypeError, ValueError):
        execution_ms = 0

    entry = record_execution(
        g.current_user["id"],
        language=language,
        target_ds=target_ds,
        mode=mode,
        status=status,
        execution_ms=execution_ms,
        output_preview=output_preview,
        error_message=error_message,
    )
    return jsonify({"status": "ok", "entry": entry}), 201


@api_bp.route("/history", methods=["DELETE"])
@require_auth
def api_clear_history():
    deleted_count = clear_execution_history_for_user(g.current_user["id"])
    return jsonify({"status": "ok", "deleted": deleted_count})
