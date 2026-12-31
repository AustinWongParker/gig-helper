"""Protection that applies to every request: known host names, CSRF, JSON only, security headers.

CSRF (signed double submit): each browser gets a `gh_csrf` cookie that page scripts can read. Every change sent to /api
must repeat it in the X-CSRF-Token header. Another website can neither read that cookie nor set that header.
"""
import hashlib
import hmac
import re
import secrets

from flask import current_app, g, jsonify, request

CSRF_COOKIE = "gh_csrf"
UNSAFE = {"POST", "PUT", "PATCH", "DELETE"}


def _sign(value: str) -> str:
    return hmac.new(current_app.config["SECRET_KEY"].encode(), f"csrf:{value}".encode(), hashlib.sha256).hexdigest()[:32]


def valid_csrf_token(token: str | None) -> bool:
    if not token or "." not in token or len(token) > 200 or not token.isascii():
        return False
    value, sig = token.rsplit(".", 1)
    return hmac.compare_digest(sig, _sign(value))


def csrf_token() -> str:
    if "csrf_token" not in g:
        have = request.cookies.get(CSRF_COOKIE)
        value = secrets.token_urlsafe(24)
        g.csrf_token = have if valid_csrf_token(have) else f"{value}.{_sign(value)}"
    return g.csrf_token


def check_host():
    if request.method == "GET" and request.path == "/api/meta":
        return None  # Render's health check
    host = request.headers.get("Host", "").strip().lower()
    m = re.fullmatch(r"(\[[0-9a-f:]+\]|[a-z0-9.-]+)(?::\d{1,5})?", host)
    if not m or m[1] not in current_app.config["ALLOWED_HOSTS"]:
        return jsonify(error="Unknown host."), 400
    return None


def check_request():
    if request.method not in UNSAFE:
        return None
    origin = request.headers.get("Origin")
    if origin and origin.rstrip("/") != request.host_url.rstrip("/"):
        return jsonify(error="Cross-site request blocked."), 403
    if not request.is_json:
        return jsonify(error="Send JSON."), 415
    cookie, header = request.cookies.get(CSRF_COOKIE), request.headers.get("X-CSRF-Token")
    if not (valid_csrf_token(cookie) and header and header.isascii() and hmac.compare_digest(cookie, header)):
        return jsonify(error="Your page is out of date. Reload it and try again."), 403
    return None


CSP = "; ".join([
    "default-src 'self'", "script-src 'self'", "style-src 'self' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com", "img-src 'self' data: https://i.ytimg.com", "connect-src 'self'",
    "frame-src https://www.youtube-nocookie.com https://player.vimeo.com",
    "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
])


def add_headers(response):
    h = response.headers
    h["Content-Security-Policy"] = CSP
    h["X-Frame-Options"] = "DENY"
    h["X-Content-Type-Options"] = "nosniff"
    h["Referrer-Policy"] = "strict-origin-when-cross-origin"
    h["Permissions-Policy"] = "geolocation=(), camera=(), microphone=(), payment=(), usb=()"
    h["Cross-Origin-Opener-Policy"] = "same-origin"
    h["Cross-Origin-Resource-Policy"] = "same-origin"
    if current_app.config["GIGHELPER_ENV"] == "production":
        h["Strict-Transport-Security"] = "max-age=31536000"
    if request.path.startswith("/api/") or response.mimetype == "text/html":
        h["Cache-Control"] = "no-store"
        token = csrf_token()
        if request.cookies.get(CSRF_COOKIE) != token:
            response.set_cookie(CSRF_COOKIE, token, max_age=31536000, path="/", httponly=False, samesite="Lax",
                                secure=current_app.config["COOKIE_SECURE"])
    return response
