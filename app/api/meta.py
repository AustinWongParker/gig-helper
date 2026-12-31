"""GET /api/meta: is the server up (Render's health check), and which version it runs, to check a release arrived."""
import os

from flask import Blueprint, jsonify

bp = Blueprint("meta", __name__, url_prefix="/api")


@bp.get("/meta")
def meta():
    return jsonify(ok=True, version=os.environ.get("RENDER_GIT_COMMIT", "")[:7])
