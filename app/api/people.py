"""What clients and musicians can do. Someone else's booking answers 404, exactly like one that doesn't exist."""
from flask import Blueprint, abort

from .. import clean
from ..auth import require, who
from ..bookings import confirm_if_ready, today
from ..extensions import limiter
from ..models import db
from .state import answer

bp = Blueprint("people", __name__, url_prefix="/api")


def _mine(key: str) -> dict:
    b = who().store.get("booking", key, lock=True)
    if b is None or b["clientId"] not in who().clients or b["status"] == "declined":
        abort(404, "We couldn't find that event.")
    return b


@bp.post("/my-events/<key>/accept")
@limiter.limit("30 per minute")
@require("clients")
def accept(key):
    d, b, store = clean.body(), _mine(key), who().store
    if b["status"] != "sent":
        abort(409, "This quote can't be accepted any more. Please contact us.")
    if d.get("total") != b["total"]:  # the price changed after the page was opened
        abort(409, "This quote has changed. Please reload the page and check it.")
    b["status"], b["touched"] = "accepted", today(store)
    confirm_if_ready(store, b)
    store.put("booking", b)
    db.session.commit()
    return answer(note="Quote accepted. Waiting for details and deposit.")


@bp.post("/my-events/<key>/music")
@limiter.limit("120 per minute")
@require("clients")
def music(key):
    d, b, store = clean.body(), _mine(key), who().store
    if b["status"] != "confirmed" or b["date"] < today(store):
        abort(409, "The music can be chosen once the event is confirmed, until the day itself.")
    b["rep"] = clean.picks(d, "rep", [r["id"] for r in store.all("repertoire")])
    b["repNote"] = clean.text(d, "repNote", 1500, lines=True)
    store.put("booking", b)
    db.session.commit()
    return answer()


@bp.post("/gigs/<key>/yes")
@limiter.limit("30 per minute")
@require("artists")
def yes(key):
    store = who().store
    b = store.get("booking", key, lock=True)
    mine = [a for a in who().artists if b and a in b["crew"]]
    if not mine or b["status"] != "confirmed":
        abort(404, "We couldn't find that event.")
    b["acks"] = list(dict.fromkeys(b["acks"] + mine))
    store.put("booking", b)
    db.session.commit()
    return answer(note="Thank you. The administrator can see your reply.")
