"""Sending email through Resend. Plain text only, so nothing a visitor typed can become a link or HTML by itself.

Backends (config.MAIL_BACKEND): resend = real; log = dev/uat, written to <data>/dev-mail.log; memory = tests;
none = production without a key.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

import requests
from flask import current_app

RESEND_URL = "https://api.resend.com/emails"
outbox: list[dict] = []
_pool = ThreadPoolExecutor(max_workers=2, thread_name_prefix="mail")


def ready() -> bool:
    return current_app.config["MAIL_BACKEND"] != "none"


def send(to: str, subject: str, text: str, reply_to: str = "") -> bool:
    """True when the email was handed over. Failures are logged without the address and return False."""
    cfg, subject = current_app.config, " ".join(subject.split())[:200]
    if cfg["MAIL_BACKEND"] == "memory":
        outbox.append({"to": to, "subject": subject, "text": text})
        return True
    if cfg["MAIL_BACKEND"] == "log":
        with (cfg["DATA_DIR"] / "dev-mail.log").open("a", encoding="utf-8") as f:
            f.write(f"[{datetime.now():%Y-%m-%d %H:%M:%S}] To: {to}\nSubject: {subject}\n\n{text}\n{'-' * 60}\n")
        return True
    if cfg["MAIL_BACKEND"] == "none":
        current_app.logger.error("Email not sent: RESEND_API_KEY is missing")
        return False
    payload = {"from": cfg["MAIL_FROM"], "to": [to], "subject": subject, "text": text}
    if reply_to:
        payload["reply_to"] = reply_to
    try:
        r = requests.post(RESEND_URL, json=payload, timeout=10, headers={"Authorization": f"Bearer {cfg['RESEND_API_KEY']}"})
    except requests.RequestException as exc:
        current_app.logger.error("Resend could not be reached: %s", type(exc).__name__)
        return False
    if r.status_code >= 300:
        current_app.logger.error("Resend error %s", r.status_code)
    return r.status_code < 300


def send_later(*args, **kwargs) -> None:
    """Send in the background. Sign-in uses this, so the answer takes as long for unknown addresses as for known ones."""
    app = current_app._get_current_object()
    if app.config["MAIL_BACKEND"] == "memory":
        send(*args, **kwargs)
        return

    def job():
        with app.app_context():
            send(*args, **kwargs)
    _pool.submit(job)
