"""Prices, automatic confirmation and reminders."""
from datetime import timedelta

from app import mail
from app.bookings import now_local, send_due_reminders
from app.content import DEFAULT_SETTINGS
from app.models import db
from app.store import Store
from conftest import DETAILS, QUOTE


def test_price_is_worked_out_on_the_server(admin, live):
    r = admin.post("/admin/quote", {**QUOTE, "total": 1, "dep": 0})
    b = live.get("booking", r.json["open"])
    e = live.get("ensemble", "quartet")
    assert b["total"] == e["price"] + e["hour"] + 180 + 15 and b["dep"] == round(b["total"] * .3)
    assert mail.outbox[-1]["to"] == "ana@client.example" and f"${b['total']:,}" in mail.outbox[-1]["text"]


def test_confirms_by_itself_only_with_deposit_and_all_details(admin, live):
    key = admin.post("/admin/quote", QUOTE).json["open"]
    assert admin.post(f"/admin/bookings/{key}/deposit").status_code == 409  # not accepted yet
    admin.post(f"/admin/bookings/{key}/accept")
    admin.post(f"/admin/bookings/{key}/deposit")
    assert live.get("booking", key)["status"] == "accepted"
    mail.outbox.clear()
    admin.put(f"/admin/bookings/{key}", DETAILS)
    b = live.get("booking", key)
    assert b["status"] == "confirmed" and [m["subject"][:9] for m in mail.outbox] == ["Confirmed"]
    admin.put(f"/admin/bookings/{key}", DETAILS)
    assert len(mail.outbox) == 1


def test_reminder_goes_once_in_the_last_48_hours(app, world, live):
    key = world["a"]

    def at(hours):
        when = now_local(DEFAULT_SETTINGS) + timedelta(hours=hours)
        b = live.get("booking", key)
        live.put("booking", b | {"date": when.date().isoformat(), "start": when.strftime("%H:%M")})
        mail.outbox.clear()
        with app.app_context():
            send_due_reminders(Store("live"))
            db.session.commit()
            send_due_reminders(Store("live"))
            db.session.commit()
        return [m["to"] for m in mail.outbox]
    assert at(50) == []
    assert at(47) == ["ana@client.example", "max@band.example"]
    crew = mail.outbox[1]["text"]
    assert "$" not in crew and "ana@" not in crew and "Chairs" in crew
    assert at(-1) == []
    assert len(at(20)) == 2  # a new date gets a new reminder


def test_failed_email_is_shown_not_hidden(app, admin, live):
    app.config["MAIL_BACKEND"] = "none"
    r = admin.post("/admin/quote", QUOTE)
    assert "could not be sent" in r.json["note"]
    assert live.get("booking", r.json["open"])["emails"][-1]["ok"] == "failed"


def test_emails_in_the_clients_language(admin):
    admin.post("/admin/quote", {**QUOTE, "lang": "fr"})
    m = mail.outbox[-1]
    assert m["subject"].startswith("Votre devis") and "Quatuor à cordes" in m["text"] and "{" not in m["text"]


def test_cancelling_and_undoing(world, live):
    ad, key = world["admin"], world["a"]
    ad.post(f"/admin/bookings/{key}/decline")
    assert world["ana"].state()["bookings"] == [] and world["maxb"].state()["bookings"] == []
    ad.post(f"/admin/bookings/{key}/restore")
    assert live.get("booking", key)["status"] == "confirmed"


def test_used_client_cannot_be_deleted(world, live):
    c = live.get("booking", world["a"])["clientId"]
    assert world["admin"].send("DELETE", f"/admin/client/{c}").status_code == 409


def test_settings_roundtrip(admin, visitor):
    s = admin.state()["settings"]
    assert admin.put("/admin/settings", {**s, "phone": "555", "payInfo": "Secret", "mile": 1.25, "tz": "America/New_York"}).status_code == 200
    assert admin.state()["settings"]["mile"] == 1.25 and visitor.state()["settings"]["phone"] == "555"
    assert admin.put("/admin/settings", {**s, "tz": "Mars/Base"}).status_code == 400


SOON = (now_local({"tz": "America/Chicago"}) + timedelta(days=60)).date().isoformat()
HIRE = {"name": "Ana Ruiz", "email": "ana@client.example", "type": "Private party", "ens": "solo-brenda", "date": SOON, "start": "18:00",
        "hours": 3, "venue": "Garden", "notes": ""}


def test_a_client_can_ask_for_one_musician(admin, visitor, live):
    assert visitor.post("/requests", HIRE).status_code == 200
    b = live.all("booking")[-1]
    assert b["ens"] == "solo-brenda" and b["crew"] == ["brenda"] and b["status"] == "request"
    assert SOON not in str(visitor.state()["musicians"])  # a request alone does not hold the day

    brenda = next(a for a in admin.state()["artists"] if a["id"] == "brenda")
    assert admin.put("/admin/artist/brenda", {**brenda, "price": 500, "hour": 100}).status_code == 200
    quote = {**QUOTE, "ens": "solo-brenda", "date": HIRE["date"], "amp": False, "miles": 0, "rid": b["id"]}
    assert admin.post("/admin/quote", quote).status_code == 200
    b = live.get("booking", b["id"])
    assert b["total"] == 600 and b["crew"] == ["brenda"] and "Brenda Rengel" in b["emails"][-1]["t"]

    assert admin.post(f"/admin/bookings/{b['id']}/accept").status_code == 200
    busy = {m["id"]: m["busy"] for m in visitor.state()["musicians"]}
    assert busy["brenda"] == [SOON] and busy["ruben"] == []
    assert visitor.post("/requests", HIRE).status_code == 409
    assert visitor.post("/requests", {**HIRE, "ens": "solo-ruben"}).status_code == 200
    assert admin.send("DELETE", "/admin/artist/brenda").status_code == 409


def test_pricing_for_another_musician_changes_the_team(admin, visitor, live):
    visitor.post("/requests", HIRE)
    b = live.all("booking")[-1]
    admin.post("/admin/quote", {**QUOTE, "ens": "solo-ruben", "rid": b["id"]})
    assert live.get("booking", b["id"])["crew"] == ["ruben"]
    admin.post("/admin/quote", {**QUOTE, "ens": "quartet", "rid": b["id"]})
    assert live.get("booking", b["id"])["crew"] == []


def test_first_musicians_are_added_once(app, admin, live):
    from app import setup_content
    assert admin.send("DELETE", "/admin/artist/claudia").status_code == 200
    with app.app_context():
        setup_content()
    assert {a["id"] for a in live.all("artist")} == {"brenda", "ruben"}


def test_the_musicians_groups_are_added_once_without_a_price(app, admin, visitor, live):
    from app import setup_content
    with app.app_context():
        setup_content()
    groups = {e["id"]: e for e in live.all("ensemble") if "rengel" in e["id"]}
    assert len(groups) == 4 and all(e["price"] == 0 and e["videos"] for e in groups.values())
    assert set(groups) <= {e["id"] for e in visitor.state()["ensembles"]}
    assert admin.send("DELETE", "/admin/ensemble/ruben-rengel-quartet").status_code == 200
    with app.app_context():
        setup_content()
    assert live.get("ensemble", "ruben-rengel-quartet") is None


def test_two_musicians_can_be_asked_for_together(admin, visitor, live):
    for key, price in (("brenda", 500), ("ruben", 700)):
        a = next(x for x in admin.state()["artists"] if x["id"] == key)
        admin.put(f"/admin/artist/{key}", {**a, "price": price, "hour": 100})
    duo = {**HIRE, "ens": "solo-brenda+ruben"}
    for bad in ("solo-", "solo-brenda+nobody", "solo-brenda+", "nothing", ""):
        assert visitor.post("/requests", {**HIRE, "ens": bad}).status_code == 400
    assert visitor.post("/requests", {**duo, "ens": "solo-brenda+ruben+brenda"}).status_code == 200
    b = live.all("booking")[-1]
    assert b["ens"] == "solo-brenda+ruben" and b["crew"] == ["brenda", "ruben"]
    quote = {**QUOTE, "ens": b["ens"], "date": HIRE["date"], "amp": False, "miles": 0, "rid": b["id"]}
    assert admin.post("/admin/quote", quote).status_code == 200
    b = live.get("booking", b["id"])
    assert b["total"] == 1400 and "Brenda Rengel & Rubén Rengel" in b["emails"][-1]["t"]
    admin.post(f"/admin/bookings/{b['id']}/accept")
    assert visitor.post("/requests", {**HIRE, "ens": "solo-ruben"}).status_code == 409  # one busy musician blocks the day
    assert visitor.post("/requests", {**HIRE, "ens": "solo-claudia+ruben"}).status_code == 409
    assert visitor.post("/requests", {**HIRE, "ens": "solo-claudia"}).status_code == 200
    assert admin.send("DELETE", "/admin/artist/ruben").status_code == 409


def test_musicians_are_booked_at_most_a_year_ahead(visitor):
    day = visitor.state()["today"]
    year = f"{int(day[:4]) + 1}{day[4:]}"
    later = f"{int(day[:4]) + 1}-12-31" if day[5:] != "12-31" else f"{int(day[:4]) + 2}-01-01"
    assert visitor.post("/requests", {**HIRE, "date": later}).status_code == 400
    if day[5:] != "02-29":
        assert visitor.post("/requests", {**HIRE, "date": year}).status_code == 200
    assert visitor.post("/requests", {**HIRE, "ens": "quartet", "date": later}).status_code == 200  # ensembles have no limit
