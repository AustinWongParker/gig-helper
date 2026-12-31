# Putting gig-helper.com online

Do these in order. Type passwords and keys yourself, only on Render or Resend, never in a file of this project or in a chat.

1. **GitHub.** The project goes to a private repository with two branches: `UAT` for trying things, `main` for the live site.
2. **Resend** (resend.com). Add the domain `gig-helper.com` and copy the DNS records it shows into the place where you manage the
   domain. Wait for "Verified", then create an API key with sending access only.
3. **Render** (render.com). New > Blueprint > choose the repository. It reads `render.yaml` and asks for:
   - `ADMIN_EMAILS`: the address you will sign in with
   - `RESEND_API_KEY`: the key from step 2
   - `MAIL_FROM`: `gig-helper.com <hello@gig-helper.com>`
4. **Look at it** on the `...onrender.com` address Render shows. Click Sign in, use your email, type the code.
5. **Settings page.** Work through "Before you open". Use "Send a test email to me".
6. **Check Ensembles**: the six groups, their descriptions and prices are made-up starters. Change or delete them.
7. **Add your musicians**, each with the email they will sign in with.
8. **Demo/Test**: play each role on sample data.
9. **Your domain.** Render > gig-helper > Settings > Custom Domains: add `www.gig-helper.com` and `gig-helper.com`, and copy the DNS
   records it shows.
10. **Before the first real client:** decide about the web service. The free one sleeps when nobody visits, so the first visit is slow.
    If you stay on it, set the GitHub repository variable `SITE_URL` to `https://www.gig-helper.com`, so `wake.yml` keeps
    reminders going out. The database is already a paid one (about $6.30 a month), so it doesn't expire.
11. **Releases that go live by themselves.** Render > gig-helper > Settings > Deploy Hook: copy the link. On GitHub: the repository's
    Settings > Secrets and variables > Actions > New repository secret, name `RENDER_DEPLOY_HOOK`, paste the link. It works like a
    password: anyone who has it can start a deploy. If it leaks, choose Regenerate hook on Render and replace the secret.

## Changing the site later

Ask in the team leader's chat. The change lands on `UAT`, you try it, you say yes. GitHub then tests it, moves it to `main`, tells Render to put it online and checks that it worked. If a deploy goes wrong: Render >
gig-helper > Events > Rollback.

## Taking the Demo/Test button away

Render > gig-helper > Environment > `DEMO_BUTTON` = `off`. Nothing in the live data changes.
