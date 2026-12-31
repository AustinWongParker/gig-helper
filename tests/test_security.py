"""Sign-in, sessions, CSRF, injection, headers, addresses."""
import re
from datetime import timedelta

import pytest

from app import config, create_app, mail
from app.models import AuthToken, LoginCode, db, utcnow
from conftest import ADMIN, HOST, QUOTE


def test_same_answer_for_known_and_unknown_addresses(visitor):
    a = visitor.post("/auth/start", {"email": ADMIN})
    b = visitor.post("/auth/start", {"email": "nobody@else.example"})
    assert a.status_code == b.status_code == 200 and a.json == b.json
    assert [m["to"] for m in mail.outbox] == [ADMIN]
    assert visitor.post("/auth/verify", {"email": "nobody@else.example", "code": "123456"}).json == \
        {"error": "That code isn't right."}


def code_of(m):
    return re.search(r"\b\d{6}\b", m["text"])[0]


def test_code_works_once_and_five_tries_only(visitor, new):
    visitor.post("/auth/start", {"email": ADMIN})
    good = code_of(mail.outbox[-1])
    bad = "000000" if good != "000000" else "111111"
    for _ in range(5):
        assert visitor.post("/auth/verify", {"email": ADMIN, "code": bad}).status_code == 400
    assert visitor.post("/auth/verify", {"email": ADMIN, "code": good}).status_code == 400
    b = new(ADMIN)
    used = code_of(mail.outbox[-1])
    assert b.state()["me"]["admin"]
    assert new().post("/auth/verify", {"email": ADMIN, "code": used}).status_code == 400


def test_wrong_codes_are_limited_per_day(visitor):
    codes = set()
    for _ in range(4):
        visitor.post("/auth/start", {"email": ADMIN})
        good = code_of(mail.outbox[-1])
        for _ in range(4):
            codes.add(visitor.post("/auth/verify", {"email": ADMIN, "code": "000000" if good != "000000" else "111111"}).status_code)
    assert codes == {400, 429}
    assert visitor.post("/auth/verify", {"email": ADMIN, "code": good}).status_code == 429


def test_code_requests_are_limited_per_network(visitor):
    got = [visitor.post("/auth/start", {"email": f"a{i}@x.example"}).status_code for i in range(12)]
    assert got == [200] * 10 + [429] * 2


def test_expired_code_and_session(app, visitor, admin):
    visitor.post("/auth/start", {"email": ADMIN})
    with app.app_context():
        db.session.execute(db.update(LoginCode).values(expires_at=utcnow() - timedelta(seconds=1)))
        db.session.execute(db.update(AuthToken).values(expires_at=utcnow() - timedelta(seconds=1)))
        db.session.commit()
    assert visitor.post("/auth/verify", {"email": ADMIN, "code": code_of(mail.outbox[-1])}).status_code == 400
    assert admin.state()["me"]["email"] is None


def test_stolen_cookie_stops_working_after_sign_out(app, admin, new):
    raw = admin.c.get_cookie("gh_session").value
    with app.app_context():
        assert raw not in [t.token_hash for t in db.session.scalars(db.select(AuthToken))]
    other = new(ADMIN)
    admin.post("/auth/signout")
    thief = new()
    thief.c.set_cookie("gh_session", raw)
    assert thief.state()["me"]["email"] is None and other.state()["me"]["admin"]
    other.post("/auth/signout", {"everywhere": True})
    assert other.state()["me"]["email"] is None


def test_made_up_cookies_give_nothing(new):
    for v in ("admin", "' OR 1=1 --", "x" * 5000, "é"):
        b = new()
        b.c.set_cookie("gh_session", v)
        assert b.get("/state").json["me"]["email"] is None


def test_csrf_origin_and_json_are_required(admin):
    c = admin.c
    token = c.get_cookie("gh_csrf").value
    url = "/api/auth/signout"
    assert c.post(url, json={}, base_url=HOST).status_code == 403
    assert c.post(url, json={}, base_url=HOST, headers={"X-CSRF-Token": "a.b"}).status_code == 403
    assert c.post(url, data="{}", base_url=HOST, headers={"X-CSRF-Token": token}).status_code == 415
    assert c.post(url, json={}, base_url=HOST, headers={"X-CSRF-Token": token, "Origin": "https://evil.example"}).status_code == 403
    assert c.post(url, json={}, base_url=HOST, headers={"X-CSRF-Token": token, "Origin": "null"}).status_code == 403
    assert admin.state()["me"]["admin"]


def test_reading_never_changes_anything(app):
    for rule in app.url_map.iter_rules():
        if "GET" in rule.methods and rule.rule.startswith("/api/"):
            assert rule.rule in ("/api/meta", "/api/state", "/api/admin/bookings/<key>/letter")


@pytest.mark.parametrize("text", ["<script>alert(1)</script>", "'; DROP TABLE record; --", "{{7*7}} {total} {url}", "${7*7}", "x\r\nBcc: a@b.example"])
def test_typed_text_stays_text(admin, visitor, live, text):
    ask = {"name": text, "email": "z@z.example", "type": "Other", "date": "2099-01-01", "hours": 2, "ens": "quartet", "notes": text}
    assert visitor.post("/requests", ask).status_code == 200
    s = admin.state()
    b = next(x for x in s["bookings"] if x["notes"])
    assert b["notes"].replace("\n", " ") == " ".join(text.split())
    r = admin.post("/admin/quote", {**QUOTE, "clientId": b["clientId"], "rid": b["id"], "venue": text})
    assert r.status_code == 200
    assert "\n" not in mail.outbox[-1]["subject"] and "\r" not in mail.outbox[-1]["subject"]
    assert len(live.all("ensemble")) == 10  # six starting ones and the musicians' four groups


@pytest.mark.parametrize("url", ["javascript:alert(1)", "http://x.example", "https://x", "data:text/html,x", 'https://a.example/"onload="x', "https://a.example/ b", "//evil.example"])
def test_only_https_links(admin, url):
    e = admin.state()["ensembles"][0]
    assert admin.put(f"/admin/ensemble/{e['id']}", {**e, "videos": [{"title": "x", "url": url}]}).status_code == 400
    s = admin.state()["settings"]
    assert admin.put("/admin/settings", {**s, "instagram": url}).status_code == 400


def test_stranger_cannot_change_a_known_clients_details(world, visitor, live):
    visitor.post("/requests", {"name": "Fake", "email": "ANA@client.example", "phone": "666", "type": "Other", "date": "2099-01-01", "ens": "quartet"})
    c = [x for x in live.all("client") if x["email"] == "ana@client.example"]
    assert len(c) == 1 and c[0]["name"] == "Ana Ruiz" and c[0]["phone"] == "555-1"


def test_public_forms_are_limited_and_trap_bots(visitor, live):
    m = {"name": "a", "email": "a@b.example", "text": "hello"}
    assert visitor.post("/messages", {**m, "fax": "1"}).status_code == 200 and live.all("message") == []
    got = [visitor.post("/messages", m).status_code for _ in range(11)]
    assert got[-1] == 429 and len(live.all("message")) == 9


@pytest.mark.parametrize("path", ["/../app/config.py", "/js/../../data/.env", "/js/..%2f..%2fdata%2f.env", "/js/..\\..\\data\\.env", "/data/.env", "/.env", "/.git/config",
                                  "/css/%2e%2e/%2e%2e/wsgi.py", "/app/config.py", "/index.html/", "/api/admin", "/js/C:/Windows/win.ini"])
def test_no_file_outside_the_website_is_served(visitor, path):
    assert visitor.c.get(path, base_url=HOST).status_code == 404


def test_headers(visitor):
    r = visitor.c.get("/", base_url=HOST)
    csp = r.headers["Content-Security-Policy"]
    assert "unsafe" not in csp and "frame-ancestors 'none'" in csp
    assert "img-src 'self' data: https://i.ytimg.com;" in csp  # our own pictures and YouTube's video stills, nothing else
    assert r.headers["X-Frame-Options"] == "DENY" and r.headers["X-Content-Type-Options"] == "nosniff"
    assert visitor.get("/state").headers["Cache-Control"] == "no-store"
    html = r.get_data(as_text=True)
    assert "style=" not in html and not re.search(r"\son\w+=", html) and not re.search(r"<script(?! src)", html)


def test_unknown_host_is_refused(visitor):
    assert visitor.c.get("/", base_url="http://evil.example").status_code == 400
    assert visitor.c.get("/api/state", base_url=HOST, headers={"Host": "localhost@evil.example"}).status_code == 400


def prod(monkeypatch, tmp_path, **env):
    base = {"GIGHELPER_ENV": "production", "SECRET_KEY": "k" * 40, "DATABASE_URL": "postgresql://u:p@h/d", "ADMIN_EMAILS": ADMIN, "RESEND_API_KEY": "", "MAIL_FROM": ""}
    for k, v in {**base, **env}.items():
        monkeypatch.setenv(k, v)
    return config.load({"DATA_DIR": tmp_path})


@pytest.mark.parametrize("gap", ["SECRET_KEY", "DATABASE_URL", "ADMIN_EMAILS"])
def test_production_refuses_to_start_half_configured(monkeypatch, tmp_path, gap):
    with pytest.raises(config.ConfigError):
        prod(monkeypatch, tmp_path, **{gap: ""})


def test_render_never_runs_in_test_mode(monkeypatch, tmp_path):
    monkeypatch.setenv("RENDER", "true")
    with pytest.raises(config.ConfigError):
        prod(monkeypatch, tmp_path, GIGHELPER_ENV="uat")


def test_production_settings(monkeypatch, tmp_path):
    monkeypatch.setenv("RENDER_EXTERNAL_HOSTNAME", "gig-helper.onrender.com")
    c = prod(monkeypatch, tmp_path)
    assert c["COOKIE_SECURE"] and c["MAIL_BACKEND"] == "none" and c["ADMIN_EMAILS"] == {ADMIN} and "localhost" not in c["ALLOWED_HOSTS"]
    assert c["SQLALCHEMY_DATABASE_URI"].startswith("postgresql+psycopg://")


def test_production_cookies_and_faked_addresses(tmp_path):
    app = create_app({"TESTING": True, "GIGHELPER_ENV": "production", "DATA_DIR": tmp_path, "SECRET_KEY": "k" * 40, "ADMIN_EMAILS": frozenset([ADMIN]),
                      "SQLALCHEMY_DATABASE_URI": f"sqlite:///{(tmp_path / 'p.db').as_posix()}", "MAIL_BACKEND": "memory", "RATELIMIT_ENABLED": False})
    with app.app_context():
        db.create_all()
    c = app.test_client()
    www = {"base_url": "https://www.gig-helper.com"}
    r = c.get("/api/meta", **www)
    token = c.get_cookie("gh_csrf", domain="www.gig-helper.com").value
    assert "Secure" in r.headers["Set-Cookie"] and r.headers["Strict-Transport-Security"]
    h = {"X-CSRF-Token": token, "Origin": "https://www.gig-helper.com"}
    mail.outbox.clear()
    c.post("/api/auth/start", json={"email": ADMIN}, headers=h, **www)
    r = c.post("/api/auth/verify", json={"email": ADMIN, "code": code_of(mail.outbox[-1])}, headers=h, **www)
    cookie = r.headers["Set-Cookie"]
    assert cookie.startswith("__Host-gh_session=") and all(x in cookie for x in ("Secure", "HttpOnly", "SameSite=Lax", "Path=/")) and "Domain" not in cookie
    # Changing X-Forwarded-For doesn't get around the limits: Cloudflare's header decides.
    got = [c.post("/api/auth/start", json={"email": f"q{i}@x.example"}, headers={**h, "X-Forwarded-For": f"9.9.9.{i}", "CF-Connecting-IP": "8.8.8.8"}, **www).status_code
           for i in range(12)]
    assert got[-1] == 429
    # S3: without Cloudflare's header, a made-up X-Forwarded-For isn't believed either.
    got = [c.post("/api/auth/start", json={"email": f"r{i}@x.example"}, headers={**h, "X-Forwarded-For": f"9.9.9.{i}"}, **www).status_code
           for i in range(12)]
    assert got[-1] == 429
    with app.app_context():
        db.engine.dispose()


# ---------- Findings of the security review before launch (docs/security-review.md) ----------

def attack(new, times, wrong=True):
    """Strangers on several networks ask for the administrator's codes and type wrong ones."""
    for i in range(times):
        b = new()
        net = {"environ_overrides": {"REMOTE_ADDR": f"10.0.{i}.1"}}
        b.get("/meta")
        h = {"X-CSRF-Token": b.c.get_cookie("gh_csrf").value}
        for _ in range(10):
            b.c.post("/api/auth/start", json={"email": ADMIN}, base_url=HOST, headers=h, **net)
            if wrong:
                b.c.post("/api/auth/verify", json={"email": ADMIN, "code": "000000"}, base_url=HOST, headers=h, **net)


def test_s1_strangers_cannot_lock_the_administrator_out(admin, new):
    attack(new, 4)
    assert new().post("/auth/start", {"email": ADMIN}).status_code == 429  # the limit itself still works
    admin.post("/auth/signout")
    assert admin.sign_in(ADMIN).state()["me"]["admin"]


def test_s1_known_browser_has_limits_too_and_only_for_its_address(admin, new):
    admin.post("/auth/signout")
    got = [admin.post("/auth/start", {"email": ADMIN}).status_code for _ in range(11)]
    assert got == [200] * 10 + [429]
    value = admin.c.get_cookie("gh_known").value
    other = new()
    other.c.set_cookie("gh_known", value[:-1] + ("0" if value[-1] != "0" else "1"))
    assert [other.post("/auth/start", {"email": "a@b.example"}).status_code for _ in range(11)][-1] == 429


def test_s1_asking_for_a_code_does_not_cancel_someone_elses(new):
    owner, stranger = new(), new()
    owner.post("/auth/start", {"email": ADMIN})
    code = code_of(mail.outbox[-1])
    stranger.post("/auth/start", {"email": ADMIN})
    for _ in range(5):
        assert stranger.post("/auth/verify", {"email": ADMIN, "code": code}).status_code == 400  # works only where asked
    assert owner.post("/auth/verify", {"email": ADMIN, "code": code}).status_code == 200


def test_s2_quote_form_cannot_make_the_site_email_a_stranger(admin, visitor, new):
    ask = {"name": "V", "email": "victim@else.example", "type": "Other", "date": "2099-01-01", "ens": "quartet"}
    assert visitor.post("/requests", ask).status_code == 200
    mail.outbox.clear()
    assert visitor.post("/auth/start", {"email": ask["email"]}).status_code == 200 and mail.outbox == []
    b = admin.state()["bookings"][0]
    admin.post("/admin/quote", {**QUOTE, "clientId": b["clientId"], "rid": b["id"]})
    assert new(ask["email"]).state()["me"]["client"]


def test_s4_removing_something_missing_says_so(admin):
    assert admin.send("DELETE", "/admin/client/harper").status_code == 404
    assert admin.send("DELETE", "/admin/client/a%00b").status_code == 404


def test_s5_live_server_shows_no_environment_or_banner(app, visitor, monkeypatch):
    from app.banner import banner_text
    monkeypatch.setenv("RENDER_GIT_COMMIT", "abcdef0123456789")
    assert visitor.get("/meta").json == {"ok": True, "version": "abcdef0"} and "env" not in visitor.state()
    assert banner_text("production") is None and banner_text("uat").startswith("UAT")
    app.config["BANNER"] = None
    assert "banner" not in visitor.state()


def test_code_is_shown_only_on_test_copies(app, visitor, monkeypatch):
    assert "testCode" not in visitor.post("/auth/start", {"email": ADMIN}).json
    for backend, shown in (("log", True), ("resend", False), ("none", False)):
        app.config["MAIL_BACKEND"] = backend
        monkeypatch.setattr(mail, "send_later", lambda *a: None)
        assert ("testCode" in visitor.post("/auth/start", {"email": ADMIN}).json) is shown
