import json
import os
import re
import signal
import subprocess
import tempfile
import time
from pathlib import Path
from typing import Any, Dict, List
from .config import Config

PYTHON_TRACE_SCRIPT = r'''
import sys, json, io, traceback

TRACE_MARKER = "__NADI_TRACE_JSON__"
MAX_STEPS = 250
steps = []
real_stdout = sys.stdout
captured_out = io.StringIO()

class TeeStdout:
    def write(self, s):
        captured_out.write(s)
        return len(s)
    def flush(self):
        pass

def safe_val(v, depth=0):
    if depth > 4:
        return "..."
    if v is None or isinstance(v, (bool, int, float, str)):
        return v
    if isinstance(v, (list, tuple)):
        return [safe_val(x, depth + 1) for x in list(v)[:64]]
    if isinstance(v, set):
        return [safe_val(x, depth + 1) for x in list(v)[:64]]
    if isinstance(v, dict):
        out = {}
        for idx, (k, val) in enumerate(v.items()):
            if idx >= 40:
                break
            out[str(k)] = safe_val(val, depth + 1)
        return out
    if hasattr(v, "__dict__"):
        out = {}
        for k, val in vars(v).items():
            if not str(k).startswith("__"):
                out[str(k)] = safe_val(val, depth + 1)
        return out
    try:
        return repr(v)
    except Exception:
        return "<object>"

def format_disp(v):
    if isinstance(v, str):
        return f'"{v}"'
    if isinstance(v, (list, dict)):
        try:
            return json.dumps(v)
        except Exception:
            return str(v)
    return str(v)

def get_call_stack(frame):
    stack = []
    cur = frame
    while cur is not None:
        if cur.f_code.co_filename == "main.py":
            stack.append(cur.f_code.co_name + "()")
        cur = cur.f_back
    stack.reverse()
    return stack or ["<module>"]

def tracer(frame, event, arg):
    if frame.f_code.co_filename != "main.py":
        return None
    if event not in ("line", "call", "return"):
        return tracer
    if len(steps) >= MAX_STEPS:
        return None
    raw_scope = {}
    vars_display = {}
    for k, v in frame.f_locals.items():
        if k.startswith("__") or callable(v):
            continue
        if type(v).__name__ in ("module", "function", "type", "builtin_function_or_method"):
            continue
        sv = safe_val(v)
        raw_scope[k] = sv
        vars_display[k] = format_disp(sv)
    for k, v in frame.f_globals.items():
        if k in raw_scope or k.startswith("__") or callable(v):
            continue
        if type(v).__name__ in ("module", "function", "type", "builtin_function_or_method"):
            continue
        sv = safe_val(v)
        raw_scope[k] = sv
        vars_display[k] = format_disp(sv)

    fn_name = frame.f_code.co_name
    exp = f"Executing line {frame.f_lineno}"
    if event == "call":
        exp = f"Entering {fn_name}()"
    elif event == "return":
        exp = f"Returning from {fn_name}(): {safe_val(arg)}"

    steps.append({
        "line": frame.f_lineno,
        "explanation": exp,
        "variables": vars_display,
        "rawScope": raw_scope,
        "callStack": get_call_stack(frame),
        "outputSoFar": captured_out.getvalue()
    })
    return tracer

with open("main.py", "r", encoding="utf-8") as f:
    source = f.read()

err_msg = None
try:
    compiled = compile(source, "main.py", "exec")
    ns = {"__name__": "__main__"}
    sys.stdout = TeeStdout()
    sys.settrace(tracer)
    try:
        exec(compiled, ns)
    finally:
        sys.settrace(None)
        sys.stdout = real_stdout
except SyntaxError as e:
    sys.settrace(None)
    sys.stdout = real_stdout
    err_msg = f"SyntaxError at Line {e.lineno or 1}: {e.msg}"
except Exception as e:
    sys.settrace(None)
    sys.stdout = real_stdout
    tb = traceback.extract_tb(e.__traceback__)
    line_num = 1
    for frame_info in reversed(tb):
        if frame_info.filename == "main.py":
            line_num = frame_info.lineno
            break
    err_msg = f"{type(e).__name__} at Line {line_num}: {e}"

final_out = captured_out.getvalue()
if steps:
    steps[-1]["outputSoFar"] = final_out

real_stdout.write(json.dumps({
    "output": final_out,
    "error": err_msg,
    "steps": steps
}))
'''


def _sandbox_env() -> Dict[str, str]:
    return {
        "PATH": os.environ.get("PATH", "/usr/local/bin:/usr/bin:/bin"),
        "LANG": "C.UTF-8",
        "PYTHONIOENCODING": "utf-8",
    }


def _clip_bytes(raw: bytes) -> str:
    if not raw:
        return ""
    if len(raw) > Config.MAX_OUTPUT_BYTES:
        raw = raw[: Config.MAX_OUTPUT_BYTES]
    return raw.decode("utf-8", errors="replace")


def _sanitize_paths(text: str, tmp_dir: str) -> str:
    if not text:
        return ""
    escaped = re.escape(tmp_dir)
    return re.sub(rf"{escaped}[/\\]?", "", text)


def _signal_name(sig_num: int) -> str:
    try:
        return signal.Signals(sig_num).name
    except Exception:
        return f"SIG{sig_num}"


def _run_subprocess(
    cmd: List[str],
    cwd: str,
    stdin_text: str,
    timeout_sec: int,
) -> Dict[str, Any]:
    try:
        proc = subprocess.run(
            cmd,
            cwd=cwd,
            input=stdin_text.encode("utf-8") if stdin_text else b"",
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=timeout_sec,
            env=_sandbox_env(),
            shell=False,
        )
        sig_name = _signal_name(-proc.returncode) if proc.returncode < 0 else None
        return {
            "exit_code": proc.returncode,
            "signal": sig_name,
            "stdout": _clip_bytes(proc.stdout),
            "stderr": _clip_bytes(proc.stderr),
            "timed_out": False,
        }
    except subprocess.TimeoutExpired as exc:
        return {
            "exit_code": None,
            "signal": "SIGKILL",
            "stdout": _clip_bytes(exc.stdout or b""),
            "stderr": _clip_bytes(exc.stderr or b""),
            "timed_out": True,
        }


def execute_program(
    language: str,
    code: str,
    stdin_text: str = "",
    mode: str = "run",
) -> Dict[str, Any]:
    started_at = time.monotonic()

    with tempfile.TemporaryDirectory(prefix="nadi-exec-") as tmp_dir:
        tmp_path = Path(tmp_dir)

        if language in ("c", "cpp"):
            is_cpp = language == "cpp"
            src_name = "main.cpp" if is_cpp else "main.c"
            (tmp_path / src_name).write_text(code, encoding="utf-8")
            out_bin = str(tmp_path / "main")

            compiler = "g++" if is_cpp else "gcc"
            compile_args = (
                [compiler, "-std=c++17", "-O2", src_name, "-o", "main"]
                if is_cpp
                else [compiler, "-std=c11", "-O2", src_name, "-o", "main", "-lm"]
            )

            compile_res = _run_subprocess(
                compile_args, tmp_dir, "", Config.COMPILE_TIMEOUT_SEC
            )
            elapsed_ms = int((time.monotonic() - started_at) * 1000)

            if compile_res["timed_out"]:
                return {
                    "status": "error",
                    "stage": "compile",
                    "output": "",
                    "error": f"{compiler} compilation timed out.",
                    "execution_ms": elapsed_ms,
                }

            if compile_res["exit_code"] != 0:
                clean_err = _sanitize_paths(
                    compile_res["stderr"] or compile_res["stdout"], tmp_dir
                ).strip()
                return {
                    "status": "error",
                    "stage": "compile",
                    "output": "",
                    "error": clean_err
                    or f"Compilation failed with exit code {compile_res['exit_code']}.",
                    "execution_ms": elapsed_ms,
                }

            run_res = _run_subprocess(
                [out_bin], tmp_dir, stdin_text, Config.RUN_TIMEOUT_SEC
            )
            elapsed_ms = int((time.monotonic() - started_at) * 1000)

            if run_res["timed_out"]:
                return {
                    "status": "error",
                    "stage": "runtime",
                    "output": run_res["stdout"],
                    "error": "Time Limit Exceeded (5s): Program took too long or waited for more input.",
                    "execution_ms": elapsed_ms,
                }

            if run_res["exit_code"] != 0 or run_res["signal"]:
                clean_err = _sanitize_paths(run_res["stderr"], tmp_dir).strip()
                reason = clean_err or (
                    f"Runtime Error (Terminated by signal {run_res['signal']})"
                    if run_res["signal"]
                    else f"Runtime Error (Exit code {run_res['exit_code']})"
                )
                return {
                    "status": "error",
                    "stage": "runtime",
                    "output": run_res["stdout"],
                    "error": reason,
                    "execution_ms": elapsed_ms,
                }

            return {
                "status": "completed",
                "output": run_res["stdout"],
                "stderr": _sanitize_paths(run_res["stderr"], tmp_dir),
                "execution_ms": elapsed_ms,
            }

        # Python 3 execution
        (tmp_path / "main.py").write_text(code, encoding="utf-8")

        if mode == "trace":
            (tmp_path / "_tracer.py").write_text(PYTHON_TRACE_SCRIPT, encoding="utf-8")
            trace_res = _run_subprocess(
                ["python3", "-u", "_tracer.py"],
                tmp_dir,
                stdin_text,
                Config.RUN_TIMEOUT_SEC,
            )
            elapsed_ms = int((time.monotonic() - started_at) * 1000)

            if trace_res["timed_out"]:
                return {
                    "status": "error",
                    "stage": "runtime",
                    "output": "",
                    "error": "Time Limit Exceeded (5s): Python trace exceeded execution limit.",
                    "execution_ms": elapsed_ms,
                }

            try:
                parsed = json.loads(trace_res["stdout"])
                if parsed.get("error"):
                    return {
                        "status": "error",
                        "stage": "runtime",
                        "output": parsed.get("output") or "",
                        "error": parsed["error"],
                        "steps": parsed.get("steps") or [],
                        "execution_ms": elapsed_ms,
                    }
                return {
                    "status": "completed",
                    "output": parsed.get("output") or "",
                    "steps": parsed.get("steps") or [],
                    "execution_ms": elapsed_ms,
                }
            except Exception:
                clean_err = _sanitize_paths(trace_res["stderr"], tmp_dir).strip()
                return {
                    "status": "error",
                    "stage": "runtime",
                    "output": "",
                    "error": clean_err or "Failed to trace Python program.",
                    "execution_ms": elapsed_ms,
                }

        py_res = _run_subprocess(
            ["python3", "-u", "main.py"],
            tmp_dir,
            stdin_text,
            Config.RUN_TIMEOUT_SEC,
        )
        elapsed_ms = int((time.monotonic() - started_at) * 1000)

        if py_res["timed_out"]:
            return {
                "status": "error",
                "stage": "runtime",
                "output": py_res["stdout"],
                "error": "Time Limit Exceeded (5s): Python program took too long or waited for more input.",
                "execution_ms": elapsed_ms,
            }

        if py_res["exit_code"] != 0 or py_res["signal"]:
            clean_err = _sanitize_paths(py_res["stderr"], tmp_dir).strip()
            return {
                "status": "error",
                "stage": "runtime",
                "output": py_res["stdout"],
                "error": clean_err
                or f"Python exited with code {py_res['exit_code']}",
                "execution_ms": elapsed_ms,
            }

        return {
            "status": "completed",
            "output": py_res["stdout"],
            "stderr": _sanitize_paths(py_res["stderr"], tmp_dir),
            "execution_ms": elapsed_ms,
        }
