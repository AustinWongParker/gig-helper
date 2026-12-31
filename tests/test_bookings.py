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
