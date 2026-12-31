# gig-helper.com

Website and back office for a live-music business. Visitors watch ensembles and ask for a quote; clients accept their quote
and choose their music; musicians see their event sheets; the administrator runs everything.

## Running it (Windows)

Needs Python 3.12. Double-click `uat.bat`: it opens a test copy on http://localhost:5201. Put `ADMIN_EMAILS=you@example.com` in
`data/.env` first. No real email is sent locally: sign-in codes are written to `data/dev-mail.log`.

Tests: `.venv\Scripts\python -m pip install -r requirements-dev.txt`, then `.venv\Scripts\python -m pytest`.

## How it's built

- `app/`: Flask server. `auth.py` decides who may do what, `store.py` is the only way to data, `bookings.py` holds the booking rules,
  `letters.py` the emails, `api/` the addresses the page calls.
- `web/`: plain HTML, CSS and JavaScript, no build step. `js/i18n.js` holds the Spanish and French.
- `docs/launch.md`: putting it online. `docs/security-review.md`: the security audit.

## Settings on Render

| Variable | What it does |
|---|---|
| `GIGHELPER_ENV` | Must be `production`. |
| `SECRET_KEY`, `DATABASE_URL` | Filled in by Render. |
| `ADMIN_EMAILS` | Who may sign in as administrator, separated by commas. |
| `RESEND_API_KEY`, `MAIL_FROM` | Sending email. Without them nobody can sign in. |
| `DEMO_BUTTON` | `off` removes the Demo/Test button. |
