"""Who is signed in, and what they may see.

A browser holds an opaque token in an HttpOnly cookie. On every request the server looks up its email and works out:
- administrator: the email is in ADMIN_EMAILS (server setting, can't be changed from the site)
- client: the email is on a client record the administrator knows about; they see only those clients' bookings
- musician: the email is on an artist record; they see only confirmed events they are assigned to
Nothing the browser sends (address, role, id) can change this.

Demo/Test: an administrator's token can hold a part to play. `who()` then answers with that part's rights only, inside
the "demo" space, so playing a client in the demo has exactly a client's rights.
"""
import hashlib
import secrets
from dataclasses import dataclass, field
from datetime import timedelta
from functools import wraps

from flask import current_app, g, jsonify, request

from .models import AuthToken, db, utcnow
from .store import Store

LIFETIME = timedelta(days=14)
TOUCH_EVERY = timedelta(minutes=10)
DEMO_ROLES = ("visitor", "client", "musician", "admin")


@dataclass
class Who:
    email: str | None = None
    admin: bool = False
    clients: list = field(default_factory=list)
    artists: list = field(default_factory=list)
    real_admin: bool = False
    demo_role: str | None = None
    demo_as: str | None = None

    @property
    def store(self) -> Store:
        return Store("demo" if self.demo_role else "live")


def hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def cookie_name() -> str:
    return "__Host-gh_session" if current_app.config["GIGHELPER_ENV"] == "production" else "gh_session"


def current_token() -> AuthToken | None:
    if "auth_token" in g:
        return g.auth_token
    g.auth_token = None
    raw = request.cookies.get(cookie_name())
    if not raw or len(raw) > 200:
        return None
    token = db.session.scalar(db.select(AuthToken).where(AuthToken.token_hash == hash_token(raw)))
    now = utcnow()
    if token is None or token.expires_at <= now:
        return None
    if now - token.last_used_at > TOUCH_EVERY:
        token.last_used_at, token.expires_at = now, now + LIFETIME
        g.refresh_cookie = raw
        db.session.commit()
    g.auth_token = token
    return token


def roles_of(email: str) -> dict:
    """Rights an email has on the live site."""
    live = Store("live")
    return {
        "admin": email in current_app.config["ADMIN_EMAILS"],
        "clients": [c["id"] for c in live.all("client") if c["email"].lower() == email and not c.get("fromForm")],
        "artists": [a["id"] for a in live.all("artist") if a["email"].lower() == email],
    }


def who() -> Who:
    if "who" in g:
        return g.who
    token = current_token()
    if token is None:
        g.who = Who()
        return g.who
    roles = roles_of(token.email)
    if roles["admin"] and token.demo_role in DEMO_ROLES and current_app.config["DEMO_BUTTON"]:
        role = token.demo_role
        g.who = Who(email=token.email, real_admin=True, demo_role=role, demo_as=token.demo_as, admin=role == "admin",
                    clients=[token.demo_as] if role == "client" else [],
                    artists=[token.demo_as] if role == "musician" else [])
    else:
        g.who = Who(email=token.email, real_admin=roles["admin"], **roles)
    return g.who


def require(role: str):
    """Only for administrators, clients or musicians. `real_admin` also works while playing a part in the demo."""
    assert role in ("admin", "clients", "artists", "real_admin")

    def wrap(view):
        @wraps(view)
        def inner(*args, **kwargs):
            w = who()
            if w.email is None:
                return jsonify(error="Please sign in."), 401
            if not getattr(w, role):
                return jsonify(error="Your account can't do that."), 403
            return view(*args, **kwargs)
        inner.required_role = role
        return inner
    return wrap


def issue_token(email: str) -> str:
    raw, now = secrets.token_urlsafe(32), utcnow()
    db.session.add(AuthToken(email=email, token_hash=hash_token(raw), created_at=now, last_used_at=now,
                             expires_at=now + LIFETIME))
    return raw


def set_cookie(response, raw: str | None):
    opts = {"path": "/", "secure": current_app.config["COOKIE_SECURE"], "httponly": True, "samesite": "Lax"}
    if raw is None:
        response.delete_cookie(cookie_name(), **opts)
    else:
        response.set_cookie(cookie_name(), raw, max_age=int(LIFETIME.total_seconds()), **opts)
    return response


def refresh_session_cookie(response):
    raw = g.pop("refresh_cookie", None)
    name = cookie_name()
    if raw is None or any(h.startswith(f"{name}=") for h in response.headers.getlist("Set-Cookie")):
        return response
    return set_cookie(response, raw)
