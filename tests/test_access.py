"""Nobody can see or do more than their role allows."""
import json

import pytest

from conftest import ADMIN, DETAILS

PUBLIC = {"/api/meta", "/api/state", "/api/auth/start", "/api/auth/verify", "/api/auth/signout", "/api/requests", "/api/messages"}


def test_every_route_is_public_on_purpose_or_has_a_role(app):
    for rule in app.url_map.iter_rules():
        if rule.rule.startswith("/api/") and rule.rule not in PUBLIC:
            role = getattr(app.view_functions[rule.endpoint], "required_role", None)
            assert role, rule.rule
            if rule.rule.startswith("/api/admin"):
                assert role == "admin", rule.rule
            if rule.rule.startswith("/api/demo"):
                assert role == "real_admin", rule.rule


def admin_calls(app, world):
    for rule in app.url_map.iter_rules():
        if rule.rule.startswith(("/api/admin", "/api/demo")):
            path = rule.rule[4:]
            path = path.replace("<key>", world["a"]).replace("<any(client, artist, ensemble, repertoire):kind>", "client")
            path = path.replace("<any(client, artist, ensemble, repertoire, message):kind>", "client")
            for step in ("deposit",):
                path = path.replace("<any(accept, deposit, undeposit, balance, unbalance, decline, restore):step>", step)
            assert "<" not in path
            for method in rule.methods - {"HEAD", "OPTIONS"}:
                yield method, path


def test_admin_routes_refuse_everyone_else(app, world, visitor):
    before = json.dumps(world["admin"].state(), sort_keys=True)
    n = 0
    for method, path in admin_calls(app, world):
        for who, code in ((visitor, 401), (world["ana"], 403), (world["maxb"], 403)):
            r = who.get(path) if method == "GET" else who.send(method, path, {"role": "admin", "admin": True})
            assert r.status_code == code, (method, path)
            n += 1
    assert n > 30
    assert json.dumps(world["admin"].state(), sort_keys=True) == before


def test_visitor_gets_no_private_data(world, visitor):
    s = visitor.state()
    assert s["bookings"] == s["clients"] == s["artists"] == s["messages"] == s["repertoire"] == []
    text = json.dumps(s)
    assert "ana@" not in text and "max@" not in text and "payInfo" not in text and ADMIN not in text
    assert all("price" not in e and "hour" not in e and all(len(o) == 1 for o in e["options"]) for e in s["ensembles"])


def test_client_sees_only_their_own_events(world):
    s = world["ana"].state()
    assert [b["id"] for b in s["bookings"]] == [world["a"]]
    text = json.dumps(s)
    assert "bob@" not in text and "Bob" not in text and "max@" not in text and s["clients"] == s["artists"] == []
    assert not {"emails", "crew", "acks", "discount", "notes"} & set(s["bookings"][0])


def test_musician_sees_no_prices_and_no_client_contacts(world):
    s = world["maxb"].state()
    assert [b["id"] for b in s["bookings"]] == [world["a"]]
    b, text = s["bookings"][0], json.dumps(s)
    assert not {"total", "dep", "deposit", "balance", "emails", "discount", "clientId", "notes", "crew"} & set(b)
    assert "ana@" not in text and "555-1" not in text and "zoe@" not in text and "payInfo" not in text
    assert world["zoe"].state()["bookings"] == []


def test_other_peoples_events_look_like_they_do_not_exist(world):
    a, b = world["a"], world["b"]
    missing = world["ana"].post("/my-events/nope/accept", {"total": 1})
    for r in (world["ana"].post(f"/my-events/{b}/accept", {"total": 1}), world["ana"].post(f"/my-events/{b}/music", {"rep": []})):
        assert r.status_code == 404 and r.json == missing.json
    assert world["zoe"].post(f"/gigs/{a}/yes").status_code == 404
    assert world["ana"].post(f"/gigs/{a}/yes").status_code == 403
    assert world["maxb"].post(f"/my-events/{a}/music", {"rep": []}).status_code == 403


def test_role_ends_at_once_when_removed(world, live):
    assert world["admin"].send("DELETE", f"/admin/artist/{world['max']}").status_code == 200
    assert world["maxb"].state()["me"]["musician"] is False
    assert world["maxb"].post(f"/gigs/{world['a']}/yes").status_code == 403
    assert live.get("booking", world["a"])["crew"] == []


def test_client_cannot_mark_a_payment_or_change_the_price(world, live):
    b = live.get("booking", world["b"])
    r = world["bob"].post(f"/my-events/{b['id']}/accept", {"total": 1, "deposit": True})
    assert r.status_code == 409
    r = world["bob"].post(f"/my-events/{b['id']}/accept", {"total": b["total"], "deposit": True, "status": "confirmed"})
    assert r.status_code == 200
    after = live.get("booking", b["id"])
    assert (after["status"], after["deposit"], after["total"]) == ("accepted", False, b["total"])


def test_music_only_when_confirmed_and_only_real_pieces(world, live):
    assert world["bob"].post(f"/my-events/{world['b']}/music", {"rep": []}).status_code == 409
    r = world["ana"].post(f"/my-events/{world['a']}/music", {"rep": ["cer0", "cer0", "hack", 5], "repNote": "Hi"})
    assert r.status_code == 200 and live.get("booking", world["a"])["rep"] == ["cer0"]


def test_unused_ids_and_odd_types_do_not_crash(world):
    ad = world["admin"]
    for bad in ([], {}, None, 5, True, "x" * 500):
        for path, body in (("/admin/quote", {"clientId": bad, "ens": bad, "rid": bad}), ("/requests", {"name": bad, "ens": bad}),
                           (f"/admin/bookings/{world['a']}", {**DETAILS, "crew": bad, "date": bad}), ("/demo/play", {"role": bad, "as": bad}),
                           (f"/admin/bookings/{world['a']}/email", {"kind": bad}), ("/auth/start", {"email": bad}), ("/auth/verify", {"email": bad, "code": bad})):
            r = ad.send("PUT" if path.startswith("/admin/bookings") and not path.endswith("email") else "POST", path, body)
            assert r.status_code < 500, (path, bad)


@pytest.mark.parametrize("role,is_admin,is_client,is_musician", [("visitor", 0, 0, 0), ("client", 0, 1, 0), ("musician", 0, 0, 1), ("admin", 1, 0, 0)])
def test_demo_part_has_exactly_that_roles_rights(world, role, is_admin, is_client, is_musician):
    ad = world["admin"]
    s = ad.post("/demo/play", {"role": role}).json["state"]
    assert (s["me"]["admin"], s["me"]["client"], s["me"]["musician"]) == (bool(is_admin), bool(is_client), bool(is_musician))
    assert "ana@" not in json.dumps(s) and world["a"] not in json.dumps(s)
    assert (ad.put("/admin/settings", {}).status_code == 403) is (not is_admin)
    if role == "musician":
        assert not any("total" in b for b in s["bookings"])


def test_demo_never_touches_live_and_never_emails(world, live):
    from app import mail
    ad = world["admin"]
    before = {k: live.all(k) for k in ("booking", "client", "artist", "ensemble", "repertoire", "message", "settings")}
    mail.outbox.clear()
    ad.post("/demo/play", {"role": "admin"})
    assert ad.put(f"/admin/bookings/{world['a']}", DETAILS).status_code == 404  # a live id isn't reachable from the demo
    from conftest import QUOTE
    r = ad.post("/admin/quote", {**QUOTE, "email": "x@real.example"})
    assert r.status_code == 200
    ad.post("/messages", {"name": "a", "email": "a@b.example", "text": "x"})
    ad.post(f"/admin/bookings/{r.json['open']}/email", {"kind": "Follow-up"})
    ad.post("/demo/reset")
    assert mail.outbox == []
    assert {k: live.all(k) for k in before} == before
    ad.post("/demo/exit")
    assert ad.state()["me"]["demo"] is None and world["a"] in json.dumps(ad.state())


def test_demo_is_for_the_administrator_and_can_be_switched_off(app, world, visitor):
    assert visitor.post("/demo/play", {"role": "admin"}).status_code == 401
    assert world["ana"].post("/demo/play", {"role": "admin"}).status_code == 403
    assert visitor.state()["me"]["canDemo"] is False
    world["admin"].post("/demo/play", {"role": "client"})
    app.config["DEMO_BUTTON"] = False
    s = world["admin"].state()
    assert s["me"]["demo"] is None and s["me"]["admin"] and not s["me"]["canDemo"]
    assert world["admin"].post("/demo/play", {"role": "admin"}).status_code == 404


def test_profiles_show_only_public_fields_of_public_musicians(world, visitor, admin):
    shown = visitor.state()["musicians"]
    assert {m["id"] for m in shown} == {"brenda", "claudia", "ruben"}  # Max and Zoe are not on the website
    assert set(shown[0]) == {"id", "name", "role", "bio", "art", "photo", "place", "highlight", "highlightText", "highlightUrl", "website", "instagram", "youtube", "videos", "busy"}
    maxi = next(a for a in admin.state()["artists"] if a["id"] == world["max"])
    assert admin.put(f"/admin/artist/{world['max']}", {**maxi, "public": True, "price": 777}).status_code == 200
    text = str(visitor.state())
    assert "Max" in text and "max@" not in text and "555-9" not in text and "777" not in text and "Ana" not in text
    assert visitor.post("/requests", {"name": "X", "email": "x@x.example", "type": "Other", "date": "2099-01-01", "ens": "solo-" + "nobody"}).status_code == 400
    for bad in ({"photo": "../../data/x.jpg"}, {"website": "javascript:alert(1)"}, {"highlightUrl": "javascript:alert(1)"}):
        assert admin.put(f"/admin/artist/{world['max']}", {**maxi, **bad}).status_code == 400
