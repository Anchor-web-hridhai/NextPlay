# Running this on Replit

## 1. Upload

Create a new Repl → **Import from ZIP** (or drag the zip into the file tree).
`node_modules` and `.next` are deliberately not in the archive — Replit installs
and builds them itself, and shipping them would blow past the upload limit for
no benefit.

## 2. Add your secrets

Open the **Secrets** panel (padlock icon) and add these. Do not put them in a
file — Repls can be public, and anything committed to one is readable.

| Key | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://tweoqgrwhvgujdfkunwm.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your publishable key — see the separate secrets file |
| `GROQ_API_KEY` | your Groq key |
| `GROQ_MODEL` | `llama-3.3-70b-versatile` |

Leave `NEXT_PUBLIC_SITE_URL` unset — the app derives it from the request
headers, so it will be correct on whatever URL Replit gives you.

## 3. Set up the database

The project is already migrated and seeded. If you are pointing this at a
**fresh** Supabase project, nothing past the login page works until you run the
SQL below.

Open the Supabase dashboard → **SQL Editor** → New query, paste the whole of
**`supabase/setup_all.sql`**, and press Run. That is all six files concatenated
in dependency order, so one paste does it.

If you would rather use the CLI:

```bash
npx supabase link --project-ref tweoqgrwhvgujdfkunwm
npx supabase db push
```

Two things to know about that route. `db push` applies `migrations/` **only** —
it never runs seed files, so you will have a schema and the sport registry but
no demo accounts, and login will still fail with `invalid_credentials`. Paste
`supabase/seed_demo.sql` into the SQL Editor afterwards to get them. And `link`
will ask for your database password, which is not the same thing as the API key.

## 4. Run

Press **Run**. It installs dependencies and starts the dev server bound to
`0.0.0.0` so Replit's proxy can reach it. First boot takes a couple of minutes
while npm installs.

Sign in with any seeded account, password `nextplay-demo`:

| Email | Role |
| --- | --- |
| `aarav@example.test` | Player, 16, left winger, academy level |
| `manav@example.test` | Player, 21, centre back, national level |
| `priya@example.test` | Scout, verified — can contact minors |
| `velocity@example.test` | Academy, verified — posts opportunities |

## 5. Point Supabase back at the Repl

**Authentication → URL Configuration → Redirect URLs**: add your Repl's URL
(`https://<repl-name>.<username>.repl.co` or the `.replit.dev` URL shown in the
webview). Without this, email confirmation and password-reset links are
rejected.

---

## Notes

- **Node version.** `.replit` requests `nodejs-20`. If the Nix module fails to
  resolve, change that line to `nodejs-22` — Next 16 needs 20.9 or newer.
- **Dev vs deploy.** The Run button starts the dev server. The Deploy button
  runs `npm run build` then `npm run start:replit`, which is what you want for
  anything you share.
- **Email confirmation.** Turning off "Confirm email" in Supabase's email
  provider settings makes testing much faster.
