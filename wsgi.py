"""Entry point.

Local (uat.bat, preview): `python wsgi.py` updates the database, adds the starter content, then serves on PORT.
Render: see startCommand in render.yaml.
"""
import os

from flask_migrate import upgrade

from app import create_app, setup_content

app = create_app()

if __name__ == "__main__":
    with app.app_context():
        upgrade()
        from app.models import db
        db.engine.dispose()
        setup_content()
    port = int(os.environ.get("PORT", "5200"))
    print(f"gig-helper ({app.config['GIGHELPER_ENV']}) running on http://localhost:{port}  (Ctrl+C to stop)", flush=True)
    app.run(host="127.0.0.1", port=port, debug=False)
