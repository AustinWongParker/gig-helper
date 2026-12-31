"""Settings, read only from the environment and the private `data/.env` file.

    GIGHELPER_ENV       dev | uat | production (default dev; on Render it must be production)
    GIGHELPER_DATA_DIR  folder for .env, the local database and the dev mail log (default <repo>/data)
    SECRET_KEY          signs CSRF tokens and hashes codes. Made once into data/.env outside production.
    DATABASE_URL        Postgres on Render. Without it: SQLite in the data folder
    ADMIN_EMAILS        who the administrators are: email addresses separated by commas (test copies: admin@test.example)
    RESEND_API_KEY      sends email. Without it (dev/uat): emails go to <data>/dev-mail.log
    MAIL_FROM           sender, e.g. "gig-helper.com <hello@gig-helper.com>"
    DEMO_BUTTON         on (default) | off: the administrator's Demo/Test button
    PORT                port to listen on
"""
import os
import secrets
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / "web"
ENVIRONMENTS = ("dev", "uat", "production")
MIN_SECRET_KEY_LENGTH = 32
LOCAL_HOSTS = ("localhost", "127.0.0.1", "[::1]")
PRODUCTION_HOSTS = ("gig-helper.com", "www.gig-helper.com")


class ConfigError(RuntimeError):
    pass


def _env(name: str) -> str:
    return os.environ.get(name, "").strip()


def _secret_key(env: str, folder: Path) -> str:
    key = _env("SECRET_KEY")
    if key or env == "production":
        return key
    folder.mkdir(parents=True, exist_ok=True)
    key = secrets.token_urlsafe(48)
    with (folder / ".env").open("a", encoding="utf-8") as f:
        f.write(f"\nSECRET_KEY={key}\n")
    os.environ["SECRET_KEY"] = key
    return key


def database_url(folder: Path) -> str:
    url = _env("DATABASE_URL")
    if not url:
        return f"sqlite:///{(folder / 'gig-helper.db').as_posix()}"
    for old in ("postgres://", "postgresql://"):  # SQLAlchemy with psycopg 3 wants its own prefix
        if url.startswith(old):
            return "postgresql+psycopg://" + url[len(old):]
    return url


def emails(text: str) -> frozenset:
    return frozenset(e.strip().lower() for e in text.split(",") if "@" in e)


def load(overrides: dict | None = None) -> dict:
    overrides = overrides or {}
    folder = Path(overrides.get("DATA_DIR") or _env("GIGHELPER_DATA_DIR") or ROOT / "data")
    load_dotenv(folder / ".env", override=False)

    env = (overrides.get("GIGHELPER_ENV") or _env("GIGHELPER_ENV") or "dev").lower()
    if env not in ENVIRONMENTS:
        raise ConfigError(f"GIGHELPER_ENV must be one of {', '.join(ENVIRONMENTS)}, not {env!r}")
    if _env("RENDER") and env != "production":
        raise ConfigError("This is a Render server: set GIGHELPER_ENV=production.")

    secret = overrides.get("SECRET_KEY") or _secret_key(env, folder)
    admins = overrides.get("ADMIN_EMAILS", emails(_env("ADMIN_EMAILS")))
    if not admins and env != "production":
        admins = frozenset(["admin@test.example"])  # so a fresh test copy works without any settings
    resend_key, mail_from = _env("RESEND_API_KEY"), _env("MAIL_FROM")
    hosts = LOCAL_HOSTS
    if env == "production":
        if len(secret) < MIN_SECRET_KEY_LENGTH:
            raise ConfigError(f"SECRET_KEY must be at least {MIN_SECRET_KEY_LENGTH} random characters in production.")
        if not _env("DATABASE_URL") and "SQLALCHEMY_DATABASE_URI" not in overrides:
            raise ConfigError("DATABASE_URL is not set. Production refuses to start without its database.")
        if not admins:
            raise ConfigError("ADMIN_EMAILS is not set. Without it nobody could sign in as administrator.")
        if resend_key and not mail_from:
            raise ConfigError("MAIL_FROM is not set. Example: gig-helper.com <hello@gig-helper.com>.")
        # Only this service's own address on onrender.com, not every site hosted there.
        own = _env("RENDER_EXTERNAL_HOSTNAME").lower()
        hosts = PRODUCTION_HOSTS + ((own,) if own else ()) + (("localhost",) if overrides.get("TESTING") else ())

    result = {
        "GIGHELPER_ENV": env,
        "DATA_DIR": folder,
        "SECRET_KEY": secret,
        "ADMIN_EMAILS": admins,
        "SQLALCHEMY_DATABASE_URI": overrides.get("SQLALCHEMY_DATABASE_URI") or database_url(folder),
        "SQLALCHEMY_ENGINE_OPTIONS": {"pool_pre_ping": True},
        "RESEND_API_KEY": resend_key,
        "MAIL_FROM": mail_from or "gig-helper.com <onboarding@resend.dev>",
        # resend | log (dev-mail.log) | memory (tests) | none (production without a key)
        "MAIL_BACKEND": "resend" if resend_key else ("log" if env != "production" else "none"),
        "DEMO_BUTTON": _env("DEMO_BUTTON").lower() != "off",
        "ALLOWED_HOSTS": hosts,
        "COOKIE_SECURE": env == "production",
        "RATELIMIT_STORAGE_URI": "memory://",
        "MAX_CONTENT_LENGTH": 64 * 1024,
    }
    result.update(overrides)
    return result
