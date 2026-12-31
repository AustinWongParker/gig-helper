"""Database tables.

`Record` holds all the business data (bookings, clients, artists...) as JSON documents, so a new field needs no database
change. Every record belongs to a space: "live" (the real business) or "demo" (the Demo/Test sample data). Only
app/store.py reads or writes records, always inside one space. Times are naive UTC.
"""
from datetime import datetime, timezone

from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import JSON, CheckConstraint, DateTime, Integer, MetaData, String, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

NAMING = {
    "ix": "ix_%(column_0_label)s", "uq": "uq_%(table_name)s_%(column_0_name)s", "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s", "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING)


db = SQLAlchemy(model_class=Base)


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Record(db.Model):
    __tablename__ = "record"
    __table_args__ = (UniqueConstraint("space", "kind", "key", name="uq_record_space_kind_key"),
                      CheckConstraint("space IN ('live', 'demo')", name="space"))
    id: Mapped[int] = mapped_column(primary_key=True)
    space: Mapped[str] = mapped_column(String(10), nullable=False)
    kind: Mapped[str] = mapped_column(String(20), nullable=False)
    key: Mapped[str] = mapped_column(String(40), nullable=False)
    data: Mapped[dict] = mapped_column(JSON, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)


class AuthToken(db.Model):
    """A signed-in browser. Only the SHA-256 of the cookie is stored. What the person may do is never stored here:
    it is worked out from their email on every request (app/auth.py)."""
    __tablename__ = "auth_token"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), index=True, nullable=False)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    last_used_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    # Demo/Test: which part an administrator is playing (visitor, client, musician, admin), or null for the real site.
    demo_role: Mapped[str | None] = mapped_column(String(10))
    demo_as: Mapped[str | None] = mapped_column(String(40))


class LoginCode(db.Model):
    __tablename__ = "login_code"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), index=True, nullable=False)
    # HMAC of the browser that asked. A code works only there, so nobody else can use up, cancel or guess it.
    browser: Mapped[str] = mapped_column(String(64), default="", server_default="", nullable=False)
    code_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class LimitEvent(db.Model):
    """Limits that survive restarts. Keyed by an HMAC of the email or network, never the email or IP itself."""
    __tablename__ = "limit_event"
    id: Mapped[int] = mapped_column(primary_key=True)
    kind: Mapped[str] = mapped_column(String(10), nullable=False)
    key: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, index=True, nullable=False)
