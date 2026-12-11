import argparse
import os
from pathlib import Path
from flask import Flask, jsonify, send_from_directory
from werkzeug.exceptions import NotFound
from backend.config import Config
from backend.db import init_db
from backend.routes import api_bp


def create_app() -> Flask:
    app = Flask(__name__, static_folder=None)
    app.config["SECRET_KEY"] = Config.SECRET_KEY
    app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024  # 1 MB request cap

    init_db()
    app.register_blueprint(api_bp)

    @app.after_request
    def apply_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault(
            "Referrer-Policy", "strict-origin-when-cross-origin"
        )
        return response

    @app.route("/", defaults={"asset_path": ""})
    @app.route("/<path:asset_path>")
    def serve_frontend(asset_path: str):
        if asset_path.startswith("api/") or asset_path == "api":
            return jsonify({"status": "error", "error": "API endpoint not found."}), 404

        dist_dir = Config.DIST_DIR
        index_file = dist_dir / "index.html"

        if not index_file.is_file():
            return (
                "NADI frontend build not found. Run `npm run build` first.",
                503,
            )

        if asset_path:
            try:
                resolved = (dist_dir / asset_path).resolve()
                dist_prefix = str(dist_dir) + os.sep
                if str(resolved).startswith(dist_prefix) and resolved.is_file():
                    rel_path = str(resolved.relative_to(dist_dir))
                    return send_from_directory(str(dist_dir), rel_path)
            except (ValueError, OSError, NotFound):
                pass

        return send_from_directory(str(dist_dir), "index.html")

    return app


app = create_app()

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="NADI Flask Server")
    parser.add_argument("--port", type=int, default=Config.PORT)
    parser.add_argument("--host", type=str, default=Config.HOST)
    args, _ = parser.parse_known_args()

    print(f"NADI Flask server listening on http://{args.host}:{args.port}")
    app.run(host=args.host, port=args.port, debug=False, threaded=True)
