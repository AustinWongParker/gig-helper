"""Serves the website in `web/`: one page plus its css, js and pictures. Unknown addresses go to the home page's 404."""
from flask import Blueprint, abort, current_app, send_from_directory

from .config import WEB_DIR

bp = Blueprint("pages", __name__)


@bp.get("/")
def index():
    return send_from_directory(WEB_DIR, "index.html")


@bp.get("/<any('robots.txt', 'sitemap.xml'):name>")
def top_file(name):
    return send_from_directory(WEB_DIR, name)


@bp.get("/favicon.ico")
def favicon():
    return send_from_directory(WEB_DIR / "img", "icon.svg")


@bp.get("/<any(css, js, img):folder>/<path:filename>")
def assets(folder, filename):
    if filename.startswith("."):
        abort(404)
    return send_from_directory(WEB_DIR / folder, filename,
                               max_age=300 if current_app.config["GIGHELPER_ENV"] == "production" else 0)
