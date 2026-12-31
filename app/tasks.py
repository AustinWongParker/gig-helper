"""Work that happens by itself: 48-hour reminders and clearing out old sign-in rows.

Any request (Render's health check included) starts it at most every 5 minutes, in the background. On a plan that
sleeps, .github/workflows/wake.yml visits the site every hour so reminders still go out.
"""
import threading
import time

from flask import current_app

from .models import AuthToken, LimitEvent, LoginCode, db, utcnow
from .store import Store

EVERY = 300
_lock = threading.Lock()


def run() -> None:
    from datetime import timedelta

    from .bookings import send_due_reminders
    now = utcnow()
    db.session.execute(db.delete(AuthToken).where(AuthToken.expires_at <= now))
    db.session.execute(db.delete(LoginCode).where(LoginCode.expires_at <= now))
    db.session.execute(db.delete(LimitEvent).where(LimitEvent.created_at <= now - timedelta(days=1)))
    db.session.commit()
    for space in ("live", "demo"):
        send_due_reminders(Store(space))
        db.session.commit()


def maybe_run(response):
    app = current_app._get_current_object()
    state = app.extensions.setdefault("gighelper_tasks", {"last": 0.0})
    if app.config.get("TESTING") or time.monotonic() - state["last"] < EVERY and state["last"]:
        return response
    state["last"] = time.monotonic()

    def job():
        if not _lock.acquire(blocking=False):
            return
        try:
            with app.app_context():
                try:
                    run()
                except Exception:
                    db.session.rollback()
                    app.logger.exception("Background work failed")
        finally:
            _lock.release()
    threading.Thread(target=job, daemon=True, name="tasks").start()
    return response
