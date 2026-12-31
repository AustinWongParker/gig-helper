# gig-helper

Website and back office for the user's live-music business. Python 3.12 Flask in `app/`, plain HTML/CSS/JS in `web/` (no build
step), Postgres on Render, SQLite locally. Sibling of moodbee and wowconsumes; same structure and deployment.

## Branches and releases
- `main` is the live site: Render deploys every push. `UAT` is for changes. Finish and test on `UAT`; move to `main` only when the user approves.
- Never commit keys, `.env`, databases or personal data. `data/` is private: don't print, delete or reformat it.
- The user types passwords, keys and card details themselves. Costs, accounts, domains and releases need their approval.
- This may become a public repo: don't write the user's email or real clients' details anywhere in it.

## Rules the code depends on
- Rights come only from `app/auth.py` (email -> role, on every request). Every route has `@require(...)` or is listed as public in `tests/test_access.py`.
- Business data only through `app/store.py`, which is tied to one space: `live` or `demo`. Demo code must never open `Store("live")` for writing.
- `app/api/state.py` lists the fields each role gets. A new field is private until added there. Musicians never get prices or client contacts.
- Check input with `app/clean.py`. Money and prices are worked out on the server. Only the administrator records payments.
- In `web/js/app.js` every value goes through `esc()`. No inline `style=`, `<script>` or `on...=`: the Content-Security-Policy blocks them.
- New visible text needs a row `[English, Spanish, French]` in `web/js/i18n.js`. Text people typed gets `data-typed`.
- Bows are drawn beside the instruments, never across the strings. Purple evening theme.
- Database change: `.venv\Scripts\flask --app wsgi db migrate -m "..."`, read the file, commit it.

## Testing
`.venv\Scripts\python -m pytest`. Local site: `uat.bat` (port 5201) or the preview `gig-helper` (5200). Codes are in `data/dev-mail.log`.
Every security finding gets a test and a row in `docs/security-review.md`.
