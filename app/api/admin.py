"""The administrator's side. Every route here needs the administrator role (tests check that none is left open)."""
from zoneinfo import ZoneInfo, available_timezones

from flask import Blueprint, abort, jsonify, request

from .. import clean
from ..auth import require, who
from ..bookings import EMPTY, act, confirm_if_ready, email_client, letter, letters, missing, players, price, today
from ..content import photos
from ..models import db
from ..store import new_id
from .public import find_client, new_client
from .state import answer

bp = Blueprint("admin", __name__, url_prefix="/api/admin")
ZONES = frozenset(available_timezones())
ARTS = ("quartet", "trio", "duo", "jazz", "spanish", "harp", "cuatro", "caracas", "violin", "cello", "viola", "piano", "solharp", "guitar", "bass", "drums", "voice", "dj")
TUNES = ("canon", "ode", "minuet", "saints", "romance", "green")
WARN = "The email could not be sent. Check the client's address, then use Send again on the event page."


def _booking(key: str) -> dict:
    b = who().store.get("booking", key, lock=True)
    if b is None:
        abort(404, "That event no longer exists.")
    return b


def _save(b: dict, note: str = "", **extra):
    who().store.put("booking", b)
    db.session.commit()
    if b["emails"] and b["emails"][-1]["ok"] == "failed" and extra.pop("mailed", False):
        note = WARN
    extra.pop("mailed", None)
    return answer(note=note, **extra)


@bp.post("/quote")
@require("admin")
def quote():
    d, store = clean.body(), who().store
    s = store.settings()
    ens = act(store, clean.text(d, "ens", 400)) or abort(400, "Choose an ensemble or a musician.")
    fields = {
        "type": clean.choice(d, "type", clean.TYPES), "ens": ens["id"], "date": clean.day(d), "start": clean.clock(d, "start"),
        "hours": clean.number(d, "hours", 1, 12, 2, step=.5), "opts": clean.picks(d, "opts", [o[0] for o in ens["options"]]),
        "amp": clean.flag(d, "amp"), "miles": clean.number(d, "miles", 0, 5000), "discount": clean.number(d, "discount", 0, 100000),
        "venue": clean.text(d, "venue", 160),
    }
    if d.get("clientId") == "new":
        name, email = clean.text(d, "name", 80, need=True), clean.email(d)
        phone, lang = clean.text(d, "phone", 40), clean.choice(d, "lang", clean.LANGS, "en")
        client = find_client(store, email) or new_client(store, name, email, phone, lang)
    else:
        client = store.get("client", d.get("clientId")) or abort(400, "Choose a client.")
    if client.pop("fromForm", None):
        store.put("client", client)
    if d.get("rid"):
        b = _booking(d["rid"])
        if b["status"] not in ("request", "sent"):
            abort(409, "This event is already past the quote step.")
    else:
        b = {**EMPTY, "id": new_id(), "title": f"{client['name']}, {fields['type'].lower()}"}
    was, now = players(b["ens"]), players(ens["id"])  # when other musicians are chosen, the team changes with them
    b["crew"] = list(dict.fromkeys([a for a in b["crew"] if a not in was] + now))
    b |= fields | {"clientId": client["id"], "status": "sent", "touched": today(store)}
    b["total"] = price(b, ens, s)
    b["dep"] = round(b["total"] * s["deposit"] / 100)
    email_client(store, b, "Quote")
    return _save(b, "Quote created. Follow-up is due in 3 days.", mailed=True, open=b["id"])


@bp.put("/bookings/<key>")
@require("admin")
def edit(key):
    d, b, store = clean.body(), _booking(key), who().store
    b |= {
        "title": clean.text(d, "title", 120, need=True), "date": clean.day(d), "call": clean.clock(d, "call"),
        "start": clean.clock(d, "start"), "venue": clean.text(d, "venue", 160), "address": clean.text(d, "address", 240),
        "dress": clean.text(d, "dress", 200), "equip": clean.text(d, "equip", 600), "parking": clean.text(d, "parking", 600),
        "crew": clean.picks(d, "crew", [a["id"] for a in store.all("artist")]),
    }
    b["acks"] = [a for a in b["acks"] if a in b["crew"]]
    done = confirm_if_ready(store, b)
    return _save(b, "The event is confirmed. Confirmation email created." if done else "Details saved.", mailed=done)


@bp.post("/bookings/<key>/<any(accept, deposit, undeposit, balance, unbalance, decline, restore):step>")
@require("admin")
def move(key, step):
    clean.body()
    b, store = _booking(key), who().store
    allowed = {
        "accept": b["status"] == "sent", "deposit": b["status"] in ("accepted", "confirmed"), "undeposit": b["deposit"],
        "balance": b["deposit"], "unbalance": b["balance"], "decline": b["status"] != "declined", "restore": b["status"] == "declined",
    }
    if not allowed[step]:
        abort(409, "That step doesn't fit this event any more. Reload the page.")
    note = {"decline": "Removed.", "restore": "Restored.", "balance": "Balance recorded."}.get(step, "Saved.")
    if step == "accept":
        b["status"] = "accepted"
    elif step in ("deposit", "undeposit"):
        b["deposit"] = step == "deposit"
        b["balance"] = b["balance"] and b["deposit"]
    elif step in ("balance", "unbalance"):
        b["balance"] = step == "balance"
    elif step == "decline":
        b["before"], b["status"] = b["status"], "declined"
    else:
        b["status"], b["before"] = b["before"] or "request", ""
    if step in ("accept", "deposit"):
        b["touched"] = today(store)
        if confirm_if_ready(store, b):
            return _save(b, "The event is confirmed. Confirmation email created.", mailed=True)
        note = "Quote accepted. Waiting for details and deposit." if step == "accept" else "Deposit recorded. Some details are still needed." if missing(b) else note
    return _save(b, note)


@bp.get("/bookings/<key>/letter")
@require("admin")
def preview(key):
    b, kind = _booking(key), request.args.get("kind", "")
    if kind not in letters.KINDS:
        abort(404)
    return jsonify(letter(who().store, b, kind))


@bp.post("/bookings/<key>/email")
@require("admin")
def email(key):
    d, b, store = clean.body(), _booking(key), who().store
    kind = clean.choice(d, "kind", letters.KINDS)
    needs = {"Quote": ("sent",), "Follow-up": ("sent",), "Confirmation": ("confirmed",), "48-hour reminder": ("confirmed",)}
    if b["status"] not in needs[kind]:
        abort(409, "That email doesn't fit this event any more.")
    entry = email_client(store, b, kind, clean.text(d, "s", 200), clean.text(d, "t", 5000, lines=True))
    if kind == "Follow-up" and entry["ok"] != "failed":
        b["touched"] = today(store)
    return _save(b, "Email sent.", mailed=True)


def _videos(d) -> list:
    v = d.get("videos", [])
    if not isinstance(v, list) or len(v) > 12 or not all(isinstance(x, dict) for x in v):
        abort(400, "Too many videos (at most 12).")
    return [{"title": clean.text(x, "title", 120, need=True), "url": clean.link(x, "url") or abort(400, "Add the video's link.")} for x in v]


def _options(d) -> list:
    v = d.get("options", [])
    if not isinstance(v, list) or len(v) > 20:
        abort(400, "At most 20 options.")
    out = {}
    for o in v:
        if not isinstance(o, list) or len(o) != 2:
            abort(400, "Each option needs a name and a price.")
        out[clean.text({"option": o[0]}, "option", 80, need=True)] = clean.number({"option price": o[1]}, "option price", 0, 100000)
    return [[k, p] for k, p in out.items()]


def _shape(kind: str, d: dict) -> dict:
    person = lambda: {"email": clean.email(d, need=kind == "client"), "phone": clean.text(d, "phone", 40),  # noqa: E731
                      "lang": clean.choice(d, "lang", clean.LANGS, "en")}
    if kind == "client":
        return {"name": clean.text(d, "name", 80, need=True), "type": clean.choice(d, "type", clean.CLIENT_TYPES), "org": clean.text(d, "org", 120),
                "website": clean.site(d, "website"), "notes": clean.text(d, "notes", 2000, lines=True), **person()}
    if kind == "artist":
        return {"name": clean.text(d, "name", 80, need=True), "role": clean.text(d, "role", 80, need=True), "bio": clean.text(d, "bio", 1500, lines=True),
                "art": clean.choice(d, "art", ARTS), "tune": clean.choice(d, "tune", TUNES, "canon"), "videos": _videos(d),
                "public": clean.flag(d, "public"), "photo": clean.choice(d, "photo", ["", *photos()], ""), "place": clean.text(d, "place", 80),
                "price": clean.number(d, "price"), "hour": clean.number(d, "hour"),
                "highlight": clean.text(d, "highlight", 80), "highlightText": clean.text(d, "highlightText", 300),
                **{k: clean.link(d, k) for k in ("highlightUrl", "website", "instagram", "youtube")}, **person()}
    if kind == "ensemble":
        return {"name": clean.text(d, "name", 80, need=True), "line": clean.text(d, "line", 160), "about": clean.text(d, "about", 1500, lines=True),
                "price": clean.number(d, "price"), "hour": clean.number(d, "hour"), "art": clean.choice(d, "art", ARTS),
                "tune": clean.choice(d, "tune", TUNES, "canon"), "options": _options(d), "videos": _videos(d)}
    return {"title": clean.text(d, "title", 160, need=True), "by": clean.text(d, "by", 120), "genre": clean.text(d, "genre", 60, need=True)}


@bp.put("/<any(client, artist, ensemble, repertoire):kind>/<key>")
@require("admin")
def save(kind, key):
    store, data = who().store, _shape(kind, clean.body())
    if key == "new":
        key = new_id()
        if len(store.all(kind)) >= 2000:
            abort(400, "That list is full.")
    elif store.get(kind, key, lock=True) is None:
        abort(404, "That entry no longer exists.")
    store.put(kind, {"id": key, **data})
    db.session.commit()
    return answer(note="Saved.")


@bp.delete("/<any(client, artist, ensemble, repertoire, message):kind>/<key>")
@require("admin")
def remove(kind, key):
    store = who().store
    if store.get(kind, key) is None:
        abort(404, "That entry no longer exists.")
    used = {"client": lambda b: b["clientId"] == key, "ensemble": lambda b: b["ens"] == key, "artist": lambda b: key in players(b["ens"])}.get(kind)
    bookings = store.all("booking")
    if used and any(used(b) for b in bookings if b["status"] != "declined"):
        abort(409, "It is used by a booking, so it can't be deleted.")
    for b in bookings:
        if used and used(b):  # a declined booking goes with its client or ensemble
            store.delete("booking", b["id"])
        elif kind == "artist" and key in b["crew"]:
            store.put("booking", b | {"crew": [a for a in b["crew"] if a != key], "acks": [a for a in b["acks"] if a != key]})
        elif kind == "repertoire" and key in b["rep"]:
            store.put("booking", b | {"rep": [r for r in b["rep"] if r != key]})
    store.delete(kind, key)
    db.session.commit()
    return answer(note="Removed.")


@bp.put("/settings")
@require("admin")
def settings():
    d, store = clean.body(), who().store
    tz = clean.text(d, "tz", 64)
    if tz not in ZONES:
        abort(400, "Choose a time zone from the list, for example America/Chicago.")
    ZoneInfo(tz)
    s = {"id": "main", "phone": clean.text(d, "phone", 40), "email": clean.email(d, need=False), "payInfo": clean.text(d, "payInfo", 1500, lines=True),
         "tz": tz, "deposit": clean.number(d, "deposit", 0, 100), "amp": clean.number(d, "amp", 0, 10000), "mile": clean.number(d, "mile", 0, 100, step=.01)}
    s["mile"] = round(s["mile"], 2)
    for k in ("instagram", "youtube", "facebook", "tiktok"):
        s[k] = clean.link(d, k)
    store.put("settings", s)
    db.session.commit()
    return answer(note="Settings saved.")
