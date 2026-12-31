"""Starting content for the live site, and the Demo/Test sample data."""
import json
from datetime import date, timedelta
from pathlib import Path

HERE = Path(__file__).parent
DEFAULT_SETTINGS = {
    "id": "main", "phone": "", "email": "", "instagram": "", "youtube": "", "facebook": "", "tiktok": "",
    "payInfo": "", "tz": "America/Chicago", "deposit": 30, "amp": 180, "mile": 1.5,
}


def photos() -> list:
    """The portraits in web/img/artists, to choose from on the artist form."""
    return sorted(p.name for p in (HERE.parents[1] / "web" / "img" / "artists").glob("*.jpg"))


def _load(name: str) -> dict:
    return json.loads((HERE / name).read_text(encoding="utf-8"))


def start_live(store) -> None:
    if store.get("settings", "main"):
        return
    data = _load("starter.json")
    for kind, key in (("ensemble", "ensembles"), ("repertoire", "repertoire")):
        for item in data[key]:
            store.put(kind, item)
    store.put("settings", dict(DEFAULT_SETTINGS))


def add_musicians(store) -> None:
    """The first musicians on the Choose Musician page. Added once: deleting or changing one later is respected."""
    if store.get("settings", "musicians-added"):
        return
    for m in _load("musicians.json")["musicians"]:
        if store.get("artist", m["id"]) is None:
            store.put("artist", m)
    store.put("settings", {"id": "musicians-added"})


def add_groups(store) -> None:
    """Groups our musicians really play in. Added once, like the musicians. Their prices are for the administrator to set."""
    if store.get("settings", "groups-added"):
        return
    for g in _load("groups.json")["ensembles"]:
        if store.get("ensemble", g["id"]) is None:
            store.put("ensemble", g)
    store.put("settings", {"id": "groups-added"})


def _day(mark: str, today: date) -> str:
    """'day:-3' is three days ago; 'sat:1' is the Saturday after next Saturday."""
    kind, _, rest = mark.partition(":")
    if kind == "day":
        n, t, clock = rest.partition("T")
        return (today + timedelta(days=int(n))).isoformat() + t + clock
    if kind == "sat":
        return (today + timedelta(days=((5 - today.weekday()) % 7 or 7) + 7 * int(rest))).isoformat()
    return mark


def fill_demo(store, today: date) -> None:
    from ..bookings import EMPTY
    store.clear()
    starter, demo = _load("starter.json"), _load("demo.json")
    store.put("settings", {**DEFAULT_SETTINGS, "phone": "(555) 010-0142", "email": "hello@demo.example",
                           "instagram": "https://instagram.com/", "youtube": "https://youtube.com/",
                           "payInfo": "Demo text: pay by bank transfer or check. Write your real instructions in Settings."})
    for kind, items in (("ensemble", starter["ensembles"]), ("repertoire", starter["repertoire"]),
                        ("artist", demo["artists"]), ("client", demo["clients"])):
        for item in items:
            store.put(kind, {"lang": "en", **item} if kind in ("artist", "client") else item)
    add_musicians(store)
    add_groups(store)
    for b in demo["bookings"]:
        b = {**EMPTY, **b, "date": _day(b["date"], today), "touched": _day(b["touched"], today)}
        b["dep"] = 0 if b["status"] == "request" else round(b["total"] * 0.3)
        b["emails"] = [{**e, "at": _day(e["at"], today) + ":00Z", "ok": "demo", "s": "", "t": ""} for e in b["emails"]]
        store.put("booking", b)
