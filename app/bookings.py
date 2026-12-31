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
    subject, text = letters.write(letters.KINDS[kind], b, client, store.get("ensemble", b["ens"]), [], site_url(),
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
        ens, music = store.get("ensemble", b["ens"]), pieces(store, b)
        for key in b["crew"]:
            a = store.get("artist", key)
            if a and a["email"]:
                deliver(store, a["email"], *letters.write(letters.CREW, b, a, ens, music, site_url(), sign=signature(s)))
        store.put("booking", b)
        count += 1
    return count
