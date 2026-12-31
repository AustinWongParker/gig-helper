"""GET /api/state: everything this person's pages need, and nothing else. Each role's view is built from an explicit
list of fields, so a new private field stays private until someone adds it here."""
from flask import Blueprint, current_app, jsonify

from .. import mail
from ..auth import who
from ..bookings import act, busy_days, missing, today
from ..content import photos

bp = Blueprint("state", __name__, url_prefix="/api")

PUBLIC_SETTINGS = ("phone", "email", "instagram", "youtube", "facebook", "tiktok", "deposit")
CLIENT_FIELDS = ("id", "title", "type", "ens", "opts", "amp", "hours", "date", "start", "venue", "address", "status",
                 "deposit", "balance", "rep", "repNote")
# What everyone may see about a musician the administrator shows on the website. Never the email, phone or prices.
PROFILE_FIELDS = ("id", "name", "role", "bio", "art", "photo", "place", "highlight", "highlightText", "highlightUrl",
                  "website", "instagram", "youtube", "videos")
MUSICIAN_FIELDS = ("id", "title", "type", "ens", "opts", "amp", "hours", "date", "start", "call", "venue", "address", "dress",
                   "equip", "parking", "status", "rep", "repNote")


def profiles(store) -> list:
    busy = busy_days(store)
    return [{k: a.get(k, "") for k in PROFILE_FIELDS} | {"busy": sorted(busy.get(a["id"], ()))} for a in store.all("artist") if a.get("public")]


def build() -> dict:
    w = who()
    store = w.store
    settings, ensembles = store.settings(), store.all("ensemble")
    out = {
        "me": {"email": w.email, "admin": w.admin, "client": bool(w.clients), "musician": bool(w.artists),
               "demo": None, "canDemo": w.real_admin and current_app.config["DEMO_BUTTON"]},
        "today": today(store),
        "settings": {k: settings[k] for k in PUBLIC_SETTINGS},
        "ensembles": [{k: e[k] for k in ("id", "name", "line", "art", "tune", "about", "videos")}
                      | {"options": [[o[0]] for o in e["options"]]} for e in ensembles],
        "musicians": profiles(store),
        "bookings": [], "clients": [], "artists": [], "repertoire": [], "messages": [],
    }
    if current_app.config["BANNER"]:
        out["banner"] = current_app.config["BANNER"]
    if w.demo_role:
        out["me"]["demo"] = {
            "role": w.demo_role, "as": w.demo_as,
            "clients": [[c["id"], c["name"]] for c in store.all("client")],
            "artists": [[a["id"], f"{a['name']}, {a['role']}"] for a in store.all("artist")],
        }
    if w.admin:
        out |= {"settings": settings, "ensembles": ensembles, "mailReady": mail.ready(), "photos": photos(),
                "clients": store.all("client"), "artists": store.all("artist"), "repertoire": store.all("repertoire"),
                "messages": store.all("message")[::-1],
                "bookings": [b | {"missing": missing(b)} for b in store.all("booking") if b["status"] != "declined"]}
        return out
    if not w.clients and not w.artists:
        return out

    out["repertoire"] = store.all("repertoire")
    bookings = store.all("booking")
    if w.clients:
        out["settings"]["payInfo"] = settings["payInfo"]
    for b in bookings:
        if b["clientId"] in w.clients and b["status"] != "declined":
            view = {k: b[k] for k in CLIENT_FIELDS} | {"asClient": True, "missing": missing(b), "ensName": (act(store, b["ens"]) or {}).get("name", "")}
            if b["status"] != "request":
                view |= {"total": b["total"], "dep": b["dep"]}
            out["bookings"].append(view)
    people = {a["id"]: a for a in store.all("artist")} if w.artists else {}
    for b in bookings:
        mine = [a for a in w.artists if a in b["crew"]]
        if mine and b["status"] == "confirmed":
            out["bookings"].append({k: b[k] for k in MUSICIAN_FIELDS} | {
                "asMusician": True, "ensName": (act(store, b["ens"]) or {}).get("name", ""), "acked": all(a in b["acks"] for a in mine),
                "with": [[people[a]["name"], people[a]["role"]] for a in b["crew"] if a in people and a not in mine]})
    return out


@bp.get("/state")
def state():
    return jsonify(build())


def answer(**extra):
    """After a change: the fresh state, plus anything the page should show."""
    return jsonify(state=build(), **extra)
