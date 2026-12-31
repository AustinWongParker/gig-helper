"""Checks everything the browser sends. Unknown fields are ignored, wrong ones are refused with a readable message."""
import re
from datetime import date

from flask import abort, request

EMAIL = re.compile(r"[a-z0-9._%+'-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}")
CONTROL = re.compile(r"[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]")
TYPES = ("Wedding ceremony", "Wedding reception", "Private party", "Corporate event", "Other")
CLIENT_TYPES = ("Individual", "Wedding coordinator", "Venue", "Corporate")
LANGS = ("en", "es", "fr")


def body() -> dict:
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400, "Send a JSON object.")
    return data


def text(d, key, limit=120, need=False, lines=False) -> str:
    v = d.get(key, "")
    if v is None:
        v = ""
    if not isinstance(v, str):
        abort(400, f"“{key}” must be text.")
    v = CONTROL.sub("", v.replace("\r\n", "\n").replace("\r", "\n")).strip()
    if not lines:
        v = " ".join(v.split())
    if len(v) > limit:
        abort(400, f"“{key}” is too long (at most {limit} characters).")
    if need and not v:
        abort(400, f"“{key}” is needed.")
    return v


def email(d, key="email", need=True) -> str:
    v = text(d, key, 254, need).lower()
    if v and not EMAIL.fullmatch(v):
        abort(400, "Please enter a valid email address.")
    return v


def day(d, key="date", need=True) -> str:
    v = text(d, key, 10, need)
    if v:
        try:
            if not re.fullmatch(r"\d{4}-\d\d-\d\d", v) or not 2020 <= date.fromisoformat(v).year <= 2100:
                raise ValueError
        except ValueError:
            abort(400, "Please enter a valid date.")
    return v


def clock(d, key) -> str:
    v = text(d, key, 5)
    if v and not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", v):
        abort(400, "Please enter a valid time.")
    return v


def number(d, key, low=0, high=100000, default=0, step=None):
    v = d.get(key, default)
    if isinstance(v, bool) or not isinstance(v, (int, float)) or v != v or not low <= v <= high:
        abort(400, f"“{key}” must be a number from {low} to {high}.")
    return round(v / step) * step if step else int(round(v))


def flag(d, key) -> bool:
    return d.get(key) is True


def choice(d, key, options, default=None):
    v = d.get(key, default)
    if not isinstance(v, str) or v not in options:
        abort(400, f"“{key}” isn't one of the choices.")
    return v


def picks(d, key, options, limit=300) -> list:
    v = d.get(key, [])
    if not isinstance(v, list) or len(v) > limit:
        abort(400, f"“{key}” must be a list.")
    allowed = set(options)
    return list(dict.fromkeys(x for x in v if isinstance(x, str) and x in allowed))


def link(d, key) -> str:
    v = text(d, key, 400)
    if v and not re.fullmatch(r"https://[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?::\d+)?(?:[/?#][^\s\"'<>\\]*)?", v):
        abort(400, "Links must start with https://")
    return v


def site(d, key) -> str:
    """A website as people write it: example.com or https://example.com/page."""
    v = text(d, key, 200)
    if v and not re.fullmatch(r"(https?://)?[A-Za-z0-9.-]+\.[A-Za-z]{2,}(/[^\s\"'<>\\]*)?", v):
        abort(400, "Please enter a valid website.")
    return v
