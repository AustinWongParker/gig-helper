"""The only way to business data. A Store is tied to one space, so demo code can never reach live records."""
import copy
import re
import secrets

from .models import Record, db

KINDS = ("booking", "client", "artist", "ensemble", "repertoire", "message", "settings")


def new_id() -> str:
    return secrets.token_hex(8)


class Store:
    def __init__(self, space: str):
        assert space in ("live", "demo")
        self.space = space

    def _query(self, kind: str):
        assert kind in KINDS
        return db.select(Record).where(Record.space == self.space, Record.kind == kind)

    def all(self, kind: str) -> list[dict]:
        return [copy.deepcopy(r.data) for r in db.session.scalars(self._query(kind).order_by(Record.id))]

    def get(self, kind: str, key, lock: bool = False) -> dict | None:
        if not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,40}", key):
            return None
        q = self._query(kind).where(Record.key == key)
        if lock:  # the row waits for this request, so two changes at once can't overwrite each other
            q = q.with_for_update().execution_options(populate_existing=True)
        r = db.session.scalar(q)
        return copy.deepcopy(r.data) if r else None

    def put(self, kind: str, data: dict) -> dict:
        r = db.session.scalar(self._query(kind).where(Record.key == data["id"]))
        if r is None:
            db.session.add(Record(space=self.space, kind=kind, key=data["id"], data=copy.deepcopy(data)))
        else:
            r.data = copy.deepcopy(data)
        db.session.flush()
        return data

    def delete(self, kind: str, key: str) -> None:
        db.session.execute(db.delete(Record).where(Record.space == self.space, Record.kind == kind, Record.key == key))

    def clear(self) -> None:
        assert self.space == "demo", "only the demo can be cleared"
        db.session.execute(db.delete(Record).where(Record.space == "demo"))

    def settings(self) -> dict:
        from .content import DEFAULT_SETTINGS
        return {**DEFAULT_SETTINGS, **(self.get("settings", "main") or {})}
