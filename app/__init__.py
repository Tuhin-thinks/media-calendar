import os
from pathlib import Path

from flask import Flask, render_template, send_from_directory

from app.routes.images import images_bp


def create_app() -> Flask:
    app = Flask(__name__)

    default_image_dir = Path(app.root_path) / "static" / "images"
    app.config["IMAGE_ROOT_DIR"] = os.getenv("IMAGE_ROOT_DIR", str(default_image_dir))

    app.register_blueprint(images_bp, url_prefix="/api")

    @app.route("/")
    def index():
        return render_template("index.html")

    @app.route("/heatmap")
    def heatmap():
        return render_template("heatmap.html")

    @app.route("/images/<path:filename>")
    def fetch_image(filename: str):
        image_dir = Path(app.config["IMAGE_ROOT_DIR"])
        return send_from_directory(image_dir, filename)

    @app.route("/<path:path>")
    def ui_fallback(path: str):
        if path.startswith("api/"):
            return {"error": "Not found"}, 404
        return render_template("index.html")

    return app
