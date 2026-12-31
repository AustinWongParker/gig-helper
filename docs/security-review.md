# Security review before launch (2026-12-30)

**Result:** nobody could get another role, see someone else's data, inject code or change an address to get further. One medium and
four small problems were found. All are fixed, each with a test in `tests/`.

**How it was done.** An independent agent attacked its own running copy: about 630 automated requests, plus a walk through the pages
as visitor, client, musician, administrator and in Demo/Test. Its findings were then checked against the code, which widened one
(S1), found one it had missed (S2) and corrected a claim that a single network was enough for S1 (it takes several). After the
fixes, hostile text was put in every kind of record and 123 page views were checked in all roles and three languages.

## Findings

| # | Severity | Finding | Status |
|---|---|---|---|
| S1 | Medium | Strangers could lock a known address, the administrator's included, out of sign-in for a day | Fixed |
| S2 | Low | The quote form could be used to have sign-in codes sent to a stranger's address | Fixed |
| S3 | Low | A made-up `X-Forwarded-For` would be believed if a request ever arrived without Cloudflare's header (from reading the code, not proven) | Fixed |
| S4 | Info | Deleting something that doesn't exist answered "Removed." | Fixed |
| S5 | Info | The server told anyone which environment it runs in | Fixed |

**S1. Lockout.** To stop code guessing, an address accepts 30 wrong codes and 30 code requests a day. From a few networks a stranger could
use those up, or cancel a code by asking for a new one. *Fix:* a code works only in the browser that asked for it. A browser that has
signed in before gets its own limits that nobody else can use up. *What remains:* on a brand-new device the administrator could still be
blocked during such an attack. Replacing `SECRET_KEY` on Render clears all limits (and signs everyone out).

**S2. Codes to strangers.** Anyone can type any address in the quote form. That created a client, and clients can be sent codes.
*Fix:* an address from the form can sign in only after the administrator sends it a quote or saves the client.

**S3. Faked network address.** Limits count per network. *Fix:* only Cloudflare's header is used; without it, visitors share one limit.

## What was attacked, and held

| Area | What was tried | Why it holds |
|---|---|---|
| Links and buttons | Pages in every role: no dead links, errors or blocked files | |
| Extra rights | Every administrator address as visitor, client and musician; other people's events; made-up role, price and "deposit paid" fields; method and path tricks | The role comes from the signed-in email, on the server, on every request. Prices are worked out there too |
| Changed addresses | `#admin-...`, other people's event ids, code in the address, paths to private files | The address only picks a page. The server never sends data the person may not see |
| Injection | HTML and script in every field, SQL, email headers, odd types, control characters, oversized input | Text is always escaped, database values are never part of a command, emails are plain text, and the browser is told to refuse foreign scripts |
| Sign-in | Guessing codes, reusing codes, made-up and stolen cookies, sending changes from another website | Codes last 10 minutes and work once, five tries each; cookies can't be read by scripts; every change needs a secret from the page |
| Finding out who is a client | Compared answers and timing for known and unknown addresses | Same answer, email is sent in the background |
| Demo/Test | Reaching real data from the demo and the reverse, sending email from it | Separate storage, administrator only, no email |
| Spam | Flooding the forms | 10 a day per network, 150 for the site, a hidden trap for bots |

## Not tested

- The real Render, Cloudflare and Resend setup: it doesn't exist yet. `docs/launch.md` has the checks to do there.
- Postgres while running: tables were generated for it, but tests here used SQLite. `.github/workflows/tests.yml` runs every test on
  Postgres after the first push. Two changes at the same instant are held apart only by Postgres.
- Overload attacks. Cloudflare in front of Render handles the usual ones.
- The administrator's mailbox is the key to everything: protect it with two-step sign-in.
