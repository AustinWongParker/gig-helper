"""GET /api/meta: is the server up. Render's health check."""
from flask import Blueprint, jsonify

bp = Blueprint("meta", __name__, url_prefix="/api")


@bp.get("/meta")
def meta():
    return jsonify(ok=True)
