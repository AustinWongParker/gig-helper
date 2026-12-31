"""Sign-in without passwords: email, then a 6-digit code sent to it. Same design as moodbee.

There is no sign-up: only administrators (ADMIN_EMAILS), clients and musicians already on file get a code. The answer is
the same for every address, so nobody can find out who the clients are. Limits are kept in the database and survive
restarts: 10 codes a day per network, 30 per address, 100 for the site; 5 tries per code, 10 wrong codes a day per address
from one network and 30 from everywhere.

Strangers could use those limits up to lock someone out. So a browser that has signed in before keeps a signed "known
browser" cookie for that address, and has its own limits that nobody else can use up. If the administrator is ever locked
out on a new device, a new SECRET_KEY on Render clears every limit (and signs everyone out).
"""
import hashlib
import hmac
import ipaddress
import re
import secrets
from datetime import timedelta

from flask import Blueprint, current_app, g, jsonify, request

from .. import letters, mail
from ..auth import current_token, issue_token, roles_of, set_cookie
from ..clean import EMAIL, LANGS, body
from ..extensions import limiter
from ..models import AuthToken, LimitEvent, LoginCode, db, utcnow
from ..security import csrf_token

bp = Blueprint("auth", __name__, url_prefix="/api/auth")

CODE_LIFETIME = timedelta(minutes=10)
MAX_ATTEMPTS = 5
CODES_PER_NETWORK, CODES_PER_ADDRESS, CODES_PER_SITE = 10, 30, 100
FAILS_PER_NETWORK, FAILS_PER_ADDRESS = 10, 30
DAY = timedelta(days=1)
SENT = "If that address is on file, a 6-digit code is on its way. It expires in 10 minutes."
EXPIRED = "That code has expired or was used too many times. Ask for a new code."


def network() -> str:
    """The IPv4 address, or the /64 network of an IPv6 address (one home gets a whole /64)."""
    try:
        ip = ipaddress.ip_address(request.remote_addr or "")
    except ValueError:
        return request.remote_addr or ""
    if ip.version == 6 and ip.ipv4_mapped is None:
        return str(ipaddress.ip_network(f"{ip}/64", strict=False))
    return str(getattr(ip, "ipv4_mapped", None) or ip)


def _hmac(text: str) -> str:
    return hmac.new(current_app.config["SECRET_KEY"].encode(), text.encode(), hashlib.sha256).hexdigest()


def count(kind: str, key: str) -> int:
    return db.session.scalar(db.select(db.func.count(LimitEvent.id)).where(
        LimitEvent.kind == kind, LimitEvent.key == _hmac(key), LimitEvent.created_at > utcnow() - DAY))


def note(kind: str, *keys: str) -> None:
    for key in keys:
        db.session.add(LimitEvent(kind=kind, key=_hmac(key)))


def device_cookie() -> str:
    return "__Host-gh_known" if current_app.config["GIGHELPER_ENV"] == "production" else "gh_known"


def known_browser(email: str) -> str | None:
    """The id of this browser, if it has signed in to this address before."""
    value, _, sig = request.cookies.get(device_cookie(), "").partition(".")
    if len(value) != 32 or not (value + sig).isascii() or not hmac.compare_digest(sig, _hmac(f"known:{email}:{value}")):
        return None
    return value


def remember_browser(response, email: str):
    value = known_browser(email) or secrets.token_hex(16)
    response.set_cookie(device_cookie(), f"{value}.{_hmac(f'known:{email}:{value}')}", max_age=31536000, path="/", httponly=True,
                        samesite="Lax", secure=current_app.config["COOKIE_SECURE"])
    return response


def limits(kind: str, email: str) -> list[tuple[str, int]]:
    """What to count, and how many a day. A known browser counts by itself only."""
    known = known_browser(email)
    if known:
        return [(f"{kind}-known:{email}|{known}", 10)]
    if kind == "sent":
        return [(f"net:{network()}", CODES_PER_NETWORK), (f"to:{email}", CODES_PER_ADDRESS)]
    return [(f"fail:{email}|{network()}", FAILS_PER_NETWORK), (f"fail:{email}", FAILS_PER_ADDRESS)]


def reached(kind: str, email: str) -> bool:
    return any(count(kind, key) >= most for key, most in limits(kind, email))


def read_email() -> str | None:
    v = body().get("email")
    v = v.strip().lower() if isinstance(v, str) else ""
    return v if len(v) <= 254 and EMAIL.fullmatch(v) else None


@bp.post("/start")
@limiter.limit("5 per minute; 30 per hour", key_func=network)
def start():
    email = read_email()
    if not email:
        return jsonify(error="Please enter a valid email address."), 400
    if not mail.ready():
        return jsonify(error="Sign-in email isn't set up on this server yet."), 503
    if reached("sent", email):
        return jsonify(error="That's a lot of codes for today. Please try again tomorrow."), 429
    # Counted for unknown addresses too, so hitting a limit says nothing about who is on file.
    note("sent", *(key for key, _ in limits("sent", email)))
    roles = roles_of(email)
    known = roles["admin"] or roles["clients"] or roles["artists"]
    code = f"{secrets.randbelow(10 ** 6):06d}"
    browser = _hmac(f"browser:{csrf_token()}")
    db.session.execute(db.delete(LoginCode).where(LoginCode.email == email, LoginCode.browser == browser))
    db.session.add(LoginCode(email=email, browser=browser, code_hash=_hmac(f"code:{email}:{code}"), expires_at=utcnow() + CODE_LIFETIME))
    # The site-wide cap protects the sender's reputation. Administrators can always get in.
    send = known and (roles["admin"] or count("sent", "site") < CODES_PER_SITE)
    if send:
        note("sent", "site")
    db.session.commit()
    if send:
        lang = body().get("lang")
        subject, text = letters.CODE[lang if lang in LANGS else "en"]
        mail.send_later(email, subject.replace("{code}", code), text.replace("{code}", code))
    if current_app.config["MAIL_BACKEND"] == "log" and send:  # test copies only: nobody gets the email, so show the code
        return jsonify(ok=True, message=SENT, testCode=code)
    return jsonify(ok=True, message=SENT)


@bp.post("/verify")
@limiter.limit("10 per minute; 60 per hour", key_func=network)
def verify():
    email, code = read_email(), str(body().get("code", "")).replace(" ", "")
    if not email or not re.fullmatch(r"[0-9]{6}", code):
        return jsonify(error="Enter the 6-digit code from the email."), 400
    fails = [key for key, _ in limits("failed", email)]
    if reached("failed", email):
        return jsonify(error="Too many wrong codes for this address today. Please try again tomorrow."), 429

    login = db.session.scalar(db.select(LoginCode).where(LoginCode.email == email, LoginCode.browser == _hmac(f"browser:{csrf_token()}")).order_by(LoginCode.id.desc()).limit(1))
    if login is None or login.expires_at <= utcnow():
        return jsonify(error=EXPIRED), 400
    # The try is counted in the database before comparing, so tries sent at the same moment all count.
    counted = db.session.execute(db.update(LoginCode).where(LoginCode.id == login.id, LoginCode.attempts < MAX_ATTEMPTS)
                                 .values(attempts=LoginCode.attempts + 1)).rowcount
    if counted != 1:
        db.session.commit()
        return jsonify(error=EXPIRED), 400
    if not hmac.compare_digest(login.code_hash, _hmac(f"code:{email}:{code}")):
        note("failed", *fails)
        db.session.commit()
        return jsonify(error="That code isn't right."), 400
    if db.session.execute(db.delete(LoginCode).where(LoginCode.id == login.id)).rowcount != 1:
        db.session.rollback()
        return jsonify(error=EXPIRED), 400
    roles = roles_of(email)
    if not (roles["admin"] or roles["clients"] or roles["artists"]):
        db.session.commit()
        return jsonify(error=EXPIRED), 400
    db.session.execute(db.delete(LimitEvent).where(LimitEvent.kind == "failed", LimitEvent.key.in_([_hmac(k) for k in fails])))
    old = current_token()  # a fresh session every time: whatever this browser had before is ended
    if old is not None:
        db.session.delete(old)
    raw = issue_token(email)
    db.session.commit()
    return remember_browser(set_cookie(jsonify(ok=True), raw), email)


@bp.post("/signout")
def signout():
    token = current_token()
    if token is not None:
        if body().get("everywhere") is True:
            db.session.execute(db.delete(AuthToken).where(AuthToken.email == token.email))
        else:
            db.session.delete(token)
        db.session.commit()
        g.pop("refresh_cookie", None)
    return set_cookie(jsonify(ok=True), None)
