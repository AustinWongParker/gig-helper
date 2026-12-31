"""gig-helper server. `create_app()` builds the Flask app; `wsgi.py` runs it."""
import ipaddress

from flask import Flask, jsonify, request
from werkzeug.exceptions import HTTPException
from werkzeug.middleware.proxy_fix import ProxyFix

from . import api, auth, banner, config, content, pages, security, tasks
from .extensions import limiter, migrate
from .models import db
from .store import Store


class ClientIPFromCloudflare:
    """Use Cloudflare's CF-Connecting-IP as the visitor's address when it holds a valid IP. Production only.
    Render sits behind Cloudflare, which overwrites this header, while X-Forwarded-For can be faked and is never used."""

    def __init__(self, wsgi_app):
        self.wsgi_app = wsgi_app

    def __call__(self, environ, start_response):
        try:
            environ["REMOTE_ADDR"] = str(ipaddress.ip_address(environ.get("HTTP_CF_CONNECTING_IP", "").strip()))
        except ValueError:
            pass
        return self.wsgi_app(environ, start_response)


def setup_content() -> None:
    """Give a new live site its starting ensembles, repertoire and settings. Never touches existing content."""
    content.start_live(Store("live"))
    content.add_musicians(Store("live"))
    content.add_groups(Store("live"))
    db.session.commit()


def create_app(overrides: dict | None = None) -> Flask:
    app = Flask(__name__, static_folder=None)
    app.config.update(config.load(overrides))
    app.config["BANNER"] = banner.banner_text(app.config["GIGHELPER_ENV"])
    app.config["DATA_DIR"].mkdir(parents=True, exist_ok=True)

    if app.config["GIGHELPER_ENV"] == "production":
        app.wsgi_app = ProxyFix(ClientIPFromCloudflare(app.wsgi_app), x_for=0, x_proto=1, x_host=1)

    db.init_app(app)
    migrate.init_app(app, db, directory=str(config.ROOT / "app" / "migrations"), render_as_batch=True)
    limiter.init_app(app)

    app.before_request(security.check_host)
    app.before_request(security.check_request)
    app.after_request(security.add_headers)
    app.after_request(auth.refresh_session_cookie)
    app.after_request(tasks.maybe_run)
    api.register(app)
    app.register_blueprint(pages.bp)
    app.cli.command("setup")(setup_content)

    @app.errorhandler(HTTPException)
    def http_error(err):
        db.session.rollback()
        if request.path.startswith("/api/"):
            message = "Too many tries. Please wait a little and try again." if err.code == 429 else err.description
            return jsonify(error=message), err.code
        return err

    @app.errorhandler(Exception)
    def server_error(err):
        app.logger.exception("Unhandled error")
        db.session.rollback()
        if request.path.startswith("/api/"):
            return jsonify(error="Something went wrong on our side."), 500
        return "Something went wrong on our side.", 500

    return app
