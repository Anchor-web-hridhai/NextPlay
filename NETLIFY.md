# Deploying NextPlay to Netlify

## Read this first: the zip cannot be drag-and-dropped

Netlify's drag-and-drop box ("Deploy manually" / Netlify Drop) **publishes files, it does not run builds**. It is for sites that are already static HTML.

NextPlay is not static. The build output lists almost every route as `ƒ` — server-rendered on demand:

```
ƒ /home     ƒ /discover     ƒ /p/[handle]     ƒ /opportunities
ƒ /messages ƒ /scouting     ƒ /go-pro         ƒ /train
```

Those need a Node runtime to exist at request time, because each one reads the signed-in user's session and queries Supabase under that user's row-level security. Dropping a zip of source files gives Netlify nothing it can serve, and dropping a zip of `.next` gives it a folder of server code it will not execute.

So use one of the two paths below. Both take about the same time.

---

## Path A — Git import (recommended)

Netlify builds it on their machines, and every push redeploys.

1. Put this folder in a Git repo and push to GitHub:

   ```bash
   git init
   git add .
   git commit -m "NextPlay"
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```

   `.gitignore` already excludes `node_modules`, `.next` and `.env.local`, so no secrets travel with it.

2. Netlify → **Add new site → Import an existing project** → pick the repo.

3. Leave the build settings alone. `netlify.toml` already sets the build command, publish directory and Node version, and Netlify installs `@netlify/plugin-nextjs` on its own once it sees Next.js.

4. Add the environment variables (next section), then deploy.

## Path B — Netlify CLI

Builds on your machine and uploads the result. No Git needed.

```bash
npm install
npm install -g netlify-cli
netlify login
netlify init
netlify deploy --build --prod
```

`--build` is the important flag. Without it the CLI uploads without building and you get the same broken result as the drag-and-drop route.

---

## Environment variables

Netlify → **Site configuration → Environment variables**. Do not commit these to the repo.

| Key | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://tweoqgrwhvgujdfkunwm.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your publishable key |
| `GROQ_API_KEY` | your Groq key — optional, the coach falls back to a deterministic checklist without it |
| `GROQ_MODEL` | `llama-3.3-70b-versatile` |

Leave `NEXT_PUBLIC_SITE_URL` **unset**. The app derives its origin from the request headers, so it stays correct on whatever URL Netlify assigns. A stale value here sends password-reset links to the wrong host.

## After the first deploy

Supabase → **Authentication → URL Configuration → Redirect URLs** → add your Netlify URL (`https://<site>.netlify.app`). Email confirmation and password reset links are rejected until you do.

## Already done

The database at `tweoqgrwhvgujdfkunwm` is migrated and seeded — 223 players, 102 scouts, 68 organizations, 24 named tournaments. Sign in with any seeded account:

| Email | Role |
| --- | --- |
| `aarav@example.test` | Player, 17, left winger, Hyderabad |
| `zaid@hoops.test` | Player, basketball, point guard |
| `priya@example.test` | Scout, verified |
| `velocity@example.test` | Academy, verified |

Password for every demo account: **`nextplay-demo`**

## One thing to change before this is real

`supabase/migrations/20260101000900_autoconfirm_dev.sql` installs a trigger that auto-confirms every new account, which disables email verification for the whole project. It exists so signups work without hitting the free tier's email rate limit. Anyone can currently sign up with an address they do not own.

Drop it before this has real players on it:

```sql
drop trigger if exists auto_confirm_email on auth.users;
```

and re-enable **Confirm email** under Supabase → Authentication → Providers → Email.
