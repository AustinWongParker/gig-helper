"""What anyone can send without signing in: a quote request and a contact message."""
from flask import Blueprint, abort, current_app, jsonify

from .. import clean, mail
from ..auth import who
from ..bookings import EMPTY, act, busy_days, last_day, players, today
from ..extensions import limiter
from ..models import db
from ..store import new_id
from .auth import count, network, note

bp = Blueprint("public", __name__, url_prefix="/api")
PER_NETWORK, PER_SITE = 10, 150  # in 24 hours


def _gate(d: dict) -> bool:
    """False for a filled-in trap field (only bots see it). Stops floods."""
    if who().demo_role:
        return True
    if count("form", f"net:{network()}") >= PER_NETWORK or count("form", "site") >= PER_SITE:
        abort(429)
    note("form", f"net:{network()}", "site")
    return not d.get("fax")


def _tell_admins(subject: str, text: str) -> None:
    if not who().demo_role:
        for a in sorted(current_app.config["ADMIN_EMAILS"]):
            mail.send_later(a, subject, text)


def find_client(store, email: str) -> dict | None:
    return next((c for c in store.all("client") if c["email"].lower() == email), None)


def new_client(store, name, email, phone="", lang="en", from_form=False) -> dict:
    """`fromForm`: anyone can type any address in the public form, so it can't sign in (or be sent codes) until the
    administrator sends it a quote or saves the client."""
    mark = {"fromForm": True} if from_form else {}
    return store.put("client", {**mark, "id": new_id(), "name": name, "type": "Individual", "org": "", "email": email, "phone": phone,
                                "website": "", "notes": "", "lang": lang})


@bp.post("/requests")
@limiter.limit("5 per minute", key_func=network)
def request_quote():
    d, store = clean.body(), who().store
    name, email = clean.text(d, "name", 80, need=True), clean.email(d)
    b = {
        "type": clean.choice(d, "type", clean.TYPES), "date": clean.day(d), "start": clean.clock(d, "start"),
        "hours": clean.number(d, "hours", 1, 12, 2, step=.5), "ens": clean.text(d, "ens", 400),
        "venue": clean.text(d, "venue", 160), "notes": clean.text(d, "notes", 1500, lines=True),
    }
    phone, lang = clean.text(d, "phone", 40), clean.choice(d, "lang", clean.LANGS, "en")
    if b["date"] < today(store):
        abort(400, "Please choose a date in the future.")
    chosen = act(store, b["ens"])
    crew = players(chosen["id"]) if chosen else []
    if not chosen or not all(store.get("artist", a).get("public") for a in crew):
        abort(400, "Choose an ensemble or a musician.")
    if crew and b["date"] > last_day(store):
        abort(400, "Musicians can be booked up to 12 months ahead.")
    if any(b["date"] in busy_days(store).get(a, ()) for a in crew):
        abort(409, "That day has just been taken. Please choose another one.")
    b |= {"ens": chosen["id"], "crew": crew}
    if _gate(d):
        # An address already on file keeps its details: a stranger typing it can't change them.
        c = find_client(store, email) or new_client(store, name, email, phone, lang, from_form=True)
        store.put("booking", {**EMPTY, **b, "id": new_id(), "clientId": c["id"], "title": f"{name}, {b['type'].lower()}",
                              "touched": today(store)})
        _tell_admins(f"New quote request: {name}", f"{name}\n{email}\n{phone}\n\n{b['type']}, {b['date']} {b['start']}\n{b['venue']}\n\n{b['notes']}\n\nOpen Quick quote to price it.")
    db.session.commit()
    return jsonify(ok=True)


@bp.post("/messages")
@limiter.limit("5 per minute", key_func=network)
def message():
    d, store = clean.body(), who().store
    m = {"id": new_id(), "name": clean.text(d, "name", 80, need=True), "email": clean.email(d),
         "text": clean.text(d, "text", 3000, need=True, lines=True), "at": today(store)}
    if _gate(d):
        store.put("message", m)
        _tell_admins(f"Message from {m['name']}", f"{m['name']}\n{m['email']}\n\n{m['text']}")
    db.session.commit()
    return jsonify(ok=True)
