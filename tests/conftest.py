import os
import re

import pytest

from app import create_app, mail, setup_content
from app.models import db
from app.store import Store

ADMIN, HOST = "boss@test.example", "http://localhost"


class Browser:
    """A visitor with their own cookies, who sends the CSRF header like the real page does."""

    def __init__(self, app):
        self.c = app.test_client()
        self.app = app

    def get(self, path):
        return self.c.get("/api" + path, base_url=HOST)

    def send(self, method, path, body=None, **headers):
        if not self.c.get_cookie("gh_csrf"):
            self.get("/meta")
        token = self.c.get_cookie("gh_csrf").value
        return self.c.open("/api" + path, method=method, json={} if body is None else body, base_url=HOST,
                           headers={"X-CSRF-Token": token, **headers})

    def post(self, path, body=None, **h):
        return self.send("POST", path, body, **h)

    def put(self, path, body=None):
        return self.send("PUT", path, body)

    def state(self):
        return self.get("/state").json

    def sign_in(self, email):
        mail.outbox.clear()
        assert self.post("/auth/start", {"email": email}).status_code == 200
        code = re.search(r"\b\d{6}\b", mail.outbox[-1]["text"])[0]
        assert self.post("/auth/verify", {"email": email, "code": code}).status_code == 200
        return self


@pytest.fixture
def app(tmp_path):
    mail.outbox.clear()
    app = create_app({"TESTING": True, "GIGHELPER_ENV": "dev", "DATA_DIR": tmp_path, "SECRET_KEY": "t" * 40, "ADMIN_EMAILS": frozenset([ADMIN]),
                      "SQLALCHEMY_DATABASE_URI": os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{(tmp_path / 't.db').as_posix()}", "MAIL_BACKEND": "memory",
                      "DEMO_BUTTON": True, "RATELIMIT_ENABLED": False})
    with app.app_context():
        db.drop_all()  # only matters for TEST_DATABASE_URL, which every test shares
        db.create_all()
        setup_content()
    yield app
    with app.app_context():
        db.engine.dispose()


@pytest.fixture
def visitor(app):
    return Browser(app)


@pytest.fixture
def admin(app):
    return Browser(app).sign_in(ADMIN)


@pytest.fixture
def new(app):
    return lambda email=None: Browser(app).sign_in(email) if email else Browser(app)


@pytest.fixture
def live(app):
    """Read or change stored records directly."""
    class Live:
        def get(self, kind, key):
            with app.app_context():
                return Store("live").get(kind, key)

        def all(self, kind, space="live"):
            with app.app_context():
                return Store(space).all(kind)

        def put(self, kind, data):
            with app.app_context():
                Store("live").put(kind, data)
                db.session.commit()
    return Live()


QUOTE = {"clientId": "new", "name": "Ana Ruiz", "email": "ana@client.example", "phone": "555-1", "lang": "en", "type": "Wedding ceremony",
         "ens": "quartet", "date": "2099-06-06", "start": "16:00", "hours": 3, "opts": [], "amp": True, "miles": 10, "discount": 0, "venue": "Hall"}
DETAILS = {"title": "Ana's wedding", "date": "2099-06-06", "call": "15:00", "start": "16:00", "venue": "Hall", "address": "1 Main St",
           "dress": "Black", "equip": "Chairs", "parking": "Free", "crew": []}


@pytest.fixture
def world(admin, new):
    """Two clients and two musicians. Ana's event is confirmed with Max playing; Bob's is only quoted."""
    art = {"role": "Violin", "bio": "", "art": "violin", "tune": "canon", "videos": [], "phone": "555-9", "lang": "en"}
    for n in ("max", "zoe"):
        assert admin.put("/admin/artist/new", {**art, "name": n.title(), "email": f"{n}@band.example"}).status_code == 200
    a = admin.post("/admin/quote", QUOTE).json["open"]
    b = admin.post("/admin/quote", {**QUOTE, "name": "Bob", "email": "bob@client.example"}).json["open"]
    max_id = next(x["id"] for x in admin.state()["artists"] if x["name"] == "Max")
    assert admin.put(f"/admin/bookings/{a}", {**DETAILS, "crew": [max_id]}).status_code == 200
    assert admin.post(f"/admin/bookings/{a}/accept").status_code == 200
    assert admin.post(f"/admin/bookings/{a}/deposit").status_code == 200
    return {"a": a, "b": b, "max": max_id, "admin": admin, "ana": new("ana@client.example"), "bob": new("bob@client.example"),
            "maxb": new("max@band.example"), "zoe": new("zoe@band.example")}
