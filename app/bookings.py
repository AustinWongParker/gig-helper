"""Booking rules: price, what's missing, automatic confirmation, emails and the 48-hour reminder."""
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from flask import current_app

from . import letters, mail
from .store import Store

EMPTY = {
    "title": "", "clientId": "", "type": "Other", "ens": "", "opts": [], "amp": False, "miles": 0, "discount": 0, "hours": 2,
    "date": "", "start": "", "call": "", "venue": "", "address": "", "dress": "", "equip": "", "parking": "", "notes": "",
    "status": "request", "before": "", "deposit": False, "balance": False, "crew": [], "acks": [], "rep": [], "repNote": "",
    "emails": [], "touched": "", "total": 0, "dep": 0, "reminded": "",
}
NEED = ("date", "start", "call", "venue", "address", "dress")


def now_local(settings: dict) -> datetime:
    return datetime.now(ZoneInfo(settings["tz"]))


def today(store: Store) -> str:
    return now_local(store.settings()).date().isoformat()


def stamp() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


SOLO = "solo-"  # a booking's `ens` is an ensemble's id, or this plus the chosen musicians' ids: solo-a, or solo-a+b for a duo
MOST = 8  # musicians in one request


def players(key: str) -> list:
    """The musicians chosen by name in a booking's `ens`. Empty for an ensemble."""
    return list(dict.fromkeys(key[len(SOLO):].split("+"))) if key.startswith(SOLO) else []


def act(store: Store, key: str) -> dict | None:
    """What a booking is for, with its prices: an ensemble, or one or more musicians chosen by name."""
    if not key.startswith(SOLO):
        return store.get("ensemble", key)
    people = [store.get("artist", a) for a in players(key)]
    if not all(people) or len(people) > MOST:
        return None
    names = [a["name"] for a in people]
    return {"id": SOLO + "+".join(a["id"] for a in people), "name": " & ".join(x for x in (", ".join(names[:-1]), names[-1]) if x), "options": [],
            "price": sum(a.get("price", 0) for a in people), "hour": sum(a.get("hour", 0) for a in people)}


def last_day(store: Store) -> str:
    """Musicians can be asked for up to 12 months ahead."""
    now = today(store)
    return f"{int(now[:4]) + 1}{now[4:]}"


def busy_days(store: Store) -> dict:
    """The days each musician is taken: {artist id: {dates}}. Only accepted and confirmed events hold a day."""
    out, now = {}, today(store)
    for b in store.all("booking"):
        if b["status"] in ("accepted", "confirmed") and b["date"] >= now:
            for key in {*b["crew"], *players(b["ens"])}:
                out.setdefault(key, set()).add(b["date"])
    return out


def missing(b: dict) -> list:
    return [k for k in NEED if not b[k]]


def price(b: dict, ens: dict, s: dict) -> int:
    extras = sum(o[1] for o in ens["options"] if o[0] in b["opts"])
    return max(0, round(ens["price"] + max(0, b["hours"] - 2) * ens["hour"] + extras + (s["amp"] if b["amp"] else 0)
                        + b["miles"] * s["mile"] - b["discount"]))


def site_url() -> str:
    env = current_app.config["GIGHELPER_ENV"]
    return "https://www.gig-helper.com" if env == "production" else "http://localhost"


def signature(s: dict) -> str:
    return "\n".join(x for x in ("gig-helper.com", s["phone"]) if x)


def pieces(store: Store, b: dict) -> list:
    chosen = {r["id"]: r["title"] for r in store.all("repertoire")}
    return [chosen[r] for r in b["rep"] if r in chosen]


def letter(store: Store, b: dict, kind: str) -> dict:
    client = store.get("client", b["clientId"]) or {"name": "", "email": ""}
    subject, text = letters.write(letters.KINDS[kind], b, client, act(store, b["ens"]), [], site_url(),
                                  sign=signature(store.settings()))
    return {"to": client["email"], "s": subject, "t": text}


def deliver(store: Store, to: str, subject: str, text: str) -> str:
    """How it went: sent, failed, or demo (the Demo/Test area never sends anything)."""
    if store.space == "demo":
        return "demo"
    return "sent" if to and mail.send(to, subject, text, reply_to=store.settings()["email"]) else "failed"


def email_client(store: Store, b: dict, kind: str, subject: str = "", text: str = "") -> dict:
    m = letter(store, b, kind)
    m["s"], m["t"] = subject or m["s"], text or m["t"]
    entry = {"kind": kind, "at": stamp(), "s": m["s"], "t": m["t"], "ok": deliver(store, m["to"], m["s"], m["t"])}
    b["emails"] = (b["emails"] + [entry])[-60:]
    return entry


def confirm_if_ready(store: Store, b: dict) -> bool:
    if b["status"] != "accepted" or not b["deposit"] or missing(b):
        return False
    b["status"] = "confirmed"
    email_client(store, b, "Confirmation")
    return True


def send_due_reminders(store: Store) -> int:
    """Send each confirmed event's reminder once, from 48 hours before it until it starts. A new date gets a new one."""
    s, count = store.settings(), 0
    now = now_local(s)
    for found in store.all("booking"):
        if found["status"] != "confirmed" or not found["start"]:
            continue
        when = f"{found['date']}T{found['start']}"
        starts = datetime.fromisoformat(when).replace(tzinfo=now.tzinfo)
        if found["reminded"] == when or not starts - timedelta(hours=48) <= now < starts:
            continue
        b = store.get("booking", found["id"], lock=True)
        if b["reminded"] == when or b["status"] != "confirmed" or f"{b['date']}T{b['start']}" != when:
            continue
        b["reminded"] = when
        email_client(store, b, "48-hour reminder")
        ens, music = act(store, b["ens"]), pieces(store, b)
        for key in b["crew"]:
            a = store.get("artist", key)
            if a and a["email"]:
                deliver(store, a["email"], *letters.write(letters.CREW, b, a, ens, music, site_url(), sign=signature(s)))
        store.put("booking", b)
        count += 1
    return count
