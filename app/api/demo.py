"""Demo/Test: lets a real administrator try the live server with sample data, in every role. See app/auth.py.

The part being played is stored with the administrator's session on the server. The demo has its own space in the database
and never sends email, except the test email below, which goes only to the administrator's own address."""
from datetime import date

from flask import Blueprint, abort, current_app, g

from .. import clean, mail
from ..auth import DEMO_ROLES, current_token, require, who
from ..bookings import today
from ..content import fill_demo
from ..extensions import limiter
from ..models import db
from ..store import Store
from .state import answer

bp = Blueprint("demo", __name__, url_prefix="/api/demo")


def _on():
    if not current_app.config["DEMO_BUTTON"]:
        abort(404)


@bp.post("/play")
@require("real_admin")
def play():
    _on()
    d, demo, token = clean.body(), Store("demo"), current_token()
    role = clean.choice(d, "role", DEMO_ROLES)
    if not demo.get("settings", "main"):
        fill_demo(demo, date.fromisoformat(today(Store("live"))))
    kind = {"client": "client", "musician": "artist"}.get(role)
    token.demo_as = None
    if kind:
        people = [p["id"] for p in demo.all(kind)]
        wanted = d.get("as") or {"client": "harper", "musician": "elena"}[role]
        token.demo_as = wanted if wanted in people else (people[0] if people else None)
    token.demo_role = role
    db.session.commit()
    g.pop("who", None)
    return answer()


@bp.post("/exit")
@require("real_admin")
def leave():
    clean.body()
    token = current_token()
    token.demo_role = token.demo_as = None
    db.session.commit()
    g.pop("who", None)
    return answer(note="You are back on the real site.")


@bp.post("/reset")
@limiter.limit("10 per minute")
@require("real_admin")
def reset():
    _on()
    clean.body()
    if not who().demo_role:
        abort(409, "Open Demo/Test first.")
    fill_demo(Store("demo"), date.fromisoformat(today(Store("live"))))
    db.session.commit()
    return answer(note="Sample data restored.")


@bp.post("/test-email")
@limiter.limit("5 per hour")
@require("real_admin")
def test_email():
    clean.body()
    if not mail.send(who().email, "gig-helper.com test email", "Email is working on gig-helper.com."):
        abort(502, "The test email could not be sent. Check RESEND_API_KEY and MAIL_FROM on Render.")
    return answer(note="Test email sent to your own address.")
