# gig-helper

Website and back office for the user's live-music business. Python 3.12 Flask in `app/`, plain HTML/CSS/JS in `web/` (no build
step), Postgres on Render, SQLite locally. Sibling of moodbee and wowconsumes; same structure and deployment.

- Never commit keys, `.env`, databases or personal data. This may become a public repo: don't write the user's email or real clients' details in it.

| Folder | What's in it |
|---|---|
| `app/` | Server: `auth.py` rights, `store.py` data, `bookings.py` rules, `letters.py` emails, `api/` routes |
| `web/` | The pages: `js/app.js`, `js/i18n.js` (Spanish, French), `js/art.js` drawings, `css/site.css` |
| `tests/`, `docs/` | pytest; launch steps and security review |

## Rules the code depends on
- Rights come only from `app/auth.py` (email -> role, on every request). Every route has `@require(...)` or is listed as public in `tests/test_access.py`.
- Business data only through `app/store.py`, which is tied to one space: `live` or `demo`. Demo code must never open `Store("live")` for writing.
- `app/api/state.py` lists the fields each role gets. A new field is private until added there. Musicians never get prices or client contacts.
- Check input with `app/clean.py`. Money and prices are worked out on the server. Only the administrator records payments.
- In `web/js/app.js` every value goes through `esc()`. No inline `style=`, `<script>` or `on...=`: the Content-Security-Policy blocks them.
- Every change visitors can see gets a line in `web/js/news.js` (the footer's version and "What's new"), in plain words and all three languages. The first change after a release starts a new entry with the next version (1.1, 1.2, ...).
- A booking's `ens` is an ensemble's id, or `solo-` and the chosen musicians' ids (`solo-a+b` is a duo). Look it up with `bookings.act()`. Only musicians marked `public` are on the website, with the fields in `PROFILE_FIELDS`.
- New visible text needs a row `[English, Spanish, French]` in `web/js/i18n.js`. Text people typed gets `data-typed`.
- Bows are drawn beside the instruments, never across the strings. Purple evening theme.
- Database change: `.venv\Scripts\flask --app wsgi db migrate -m "..."`, read the file, commit it.

## Testing
`.venv\Scripts\python -m pytest` (install `requirements-dev.txt` first). Start: `uat.bat` (5201). Previews in `.claude/launch.json`: `uat` and `gig-helper` (5200).
On test copies sign in as `admin@test.example`; the code is filled in for you. Every security finding gets a test and a row in `docs/security-review.md`.

## Environments

Every change goes to `UAT` first, then to production. Nothing skips UAT, fixes included.

| Branch | Purpose | Folder | Address |
|---|---|---|---|
| `UAT` | Testing: all changes and fixes land here first | `../gig-helper-uat` | http://localhost:5201 (`uat.bat`) |
| `main` | Production: the version people rely on | `this folder` | https://gig-helper.onrender.com, later https://www.gig-helper.com, on Render |

Releases only ever fast-forward, so production runs the exact commit tested on UAT.

`data/` holds keys and private data. Never commit, print, delete or reformat it as part of a task.

## Team workflow

Sessions play one of two roles. To tell which, compare `git rev-parse --git-dir` with
`git rev-parse --git-common-dir`: the same means leader, different means worker.
The UAT folder is for running that branch, not for workers to work in.

### Leader (the session in the main folder)

The main folder stays on `main`. Work on `UAT` with `git -C <UAT folder>`.

1. Split the user's request into tasks and list the files each will touch.
2. Do small fixes yourself, directly on `UAT`, when no worker is using those files. Give workers the tasks big enough
   to be worth their own session.
3. Run workers in parallel only if their files don't overlap. Queue the rest until the earlier one is on `UAT`.
4. Start one session per task, each in its own worktree cut from `UAT` (`source_branch: "UAT"`). Never share a checkout.
   The brief names the goal, the files it may edit, and what done looks like. If sessions can't be started, use
   subagents with their own worktree, and have each run `git merge UAT` first.
5. When a worker reports, read its diff and check the result yourself. Then merge one branch at a time into `UAT` with
   `git merge --no-ff <branch>` and run the tests after each merge. Push `UAT` if there is a remote.
   The user has approved this for tasks they asked for. Ask first if the result differs from the request, or if it
   deletes a feature.
6. If a merge conflicts, run `git merge --abort` and have the worker update its branch from `UAT`.
   If tests fail after a merge, undo it with `git revert -m 1 <merge commit>`.
7. Tell the user what is on `UAT` to try, what to check, and what is still running.

### Releasing

The user tests on UAT and says yes in the leader's chat. Everything after that is automatic: GitHub tests the version, moves `main`,
tells Render to put it online (secret `RENDER_DEPLOY_HOOK`) and waits until the live site shows it. Never push `main` by hand.

1. **Check UAT** before asking: no half-finished work (revert it first), tests pass, it runs without errors. Tell the user what to try.
   Pushes don't reliably start the tests on GitHub: run `gh workflow run tests.yml --ref UAT` after pushing `UAT`.
2. **Release**, only when the user approves that version (UAT must not have changed since they tried it):
   `gh workflow run tests.yml --ref UAT -f release=true -f commit=$(git rev-parse origin/UAT)`, then follow it with `gh run view`.
   It stops by itself if tests fail or UAT moved.
3. **Check the live site**: `/api/meta` shows the first 7 characters of the released commit (a deploy takes a few minutes), the home page and
   sign-in page load. Then `git pull --ff-only` in the main folder, and report. If the release says Render didn't deploy, ask the user what Render's Events page says.
4. **If the live site breaks**, tell the user and offer: at once, Render > gig-helper > Rollback (the user clicks it); then `git revert` on `UAT` and a normal release.

Approval for one release does not cover the next one.

### Going online

Before the first public release, start a worker for a security review: keys out of the code, checked input, limits on
how often visitors can use paid or limited services, and private files unreachable. Costs, accounts, domains and the
release itself need the user's approval. The user types passwords, keys and card details themselves.

### Worker (a session in a worktree)

1. Edit only the files in your brief. If you need another file, tell the leader before touching it.
2. Never edit the main or UAT folders, or commit to or merge into those branches.
3. Keep changes small: no reformatting or cleanup outside the task.
4. When finished, commit, run `git merge UAT`, and resolve any conflict on your branch, keeping both sides' intent.
   Then run the tests and try the change.
5. Report the branch name, the files changed, the test results, and anything left undone.

GitHub has only two branches, `UAT` and `main`. Worker branches stay on this computer and are deleted after merging.
Only the leader pushes, and only as described above. Nobody rewrites history on the two permanent branches or
force-deletes unmerged branches.
