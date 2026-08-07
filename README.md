# NextPlay

A verified sports profile for grassroots athletes, and a way for scouts,
academies and clubs to find them.

Next.js 16 (App Router, RSC-first) · Supabase (Postgres + Auth + Storage + RLS) ·
Tailwind v4 · TypeScript. Dark by default, light on request.

---

## Running it locally

```bash
npm install
npm run dev
```

The app boots without a backend: marketing pages render and the auth screens say
plainly that no project is attached. To go further you need Supabase.

## 1. Connect Supabase

1. Create a project at [supabase.com](https://supabase.com) (free tier is enough).
2. Copy `.env.example` to `.env.local` and fill in **Project Settings → Data API**:
   - `NEXT_PUBLIC_SUPABASE_URL` — `https://<project-ref>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — the anon / publishable key
3. Create the schema. **Nothing past the login page works until this is done** —
   an empty project answers every query with `PGRST205: Could not find the
   table`, and every login with `invalid_credentials`, because no accounts
   exist yet.

   **Fastest path** — dashboard → **SQL Editor** → New query → paste the whole
   of `supabase/setup_all.sql` → Run. That file is everything below,
   concatenated in order.

   **Or with the CLI:**

   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```

   `db push` applies `migrations/` only — it does **not** run seed files. So
   after a push you have a working schema and the sport registry, but no demo
   accounts; paste `supabase/seed_demo.sql` separately if you want them.

   | File | What it does | `db push` |
   | --- | --- | --- |
   | `migrations/20260101000100_init.sql` | Schema, enums, indexes, `handle_new_user` trigger | yes |
   | `migrations/20260101000200_rls.sql` | RLS, `can_message` gate, `public_players` view | yes |
   | `migrations/20260101000300_storage.sql` | The `media` bucket and its write policies | yes |
   | `migrations/20260101000400_notifications.sql` | Notification triggers | yes |
   | `migrations/20260101000500_reference_data.sql` | Sport registry — football and cricket | yes |
   | `seed_demo.sql` | **Development only.** 15 invented players, 2 scouts, 2 clubs, listings and posts, all sharing the password `nextplay-demo`. | no |

   The sport registry is a migration rather than a seed on purpose: the app
   cannot function without it, and `db push` would silently skip a seed file.

4. **Auth → Providers → Email**: turning off "Confirm email" makes local testing
   much faster. Both paths are handled — with it on, signup shows a
   "check your email" state.
5. Regenerate the database types so they track the migrations:

   ```bash
   npx supabase gen types typescript --linked > types/database.ts
   ```

## 2. The AI Coach (optional)

Set `GROQ_API_KEY` and the coach answers through Groq's OpenAI-compatible
endpoint. Without it, the coach falls back to a deterministic checklist computed
from the player's own profile score — and says so on screen rather than
pretending a model is behind it. `GROQ_MODEL` defaults to
`llama-3.3-70b-versatile`.

## 3. Deploying

This is a **dynamic** app: server components, server actions, per-request auth.
It needs a Node runtime — a static export would break everything behind the
login. Free tiers that work:

**Vercel** (recommended — zero config for Next.js 16):

```bash
npx vercel
```

Then add the environment variables in the Vercel dashboard under
**Settings → Environment Variables**:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | your project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon key |
| `GROQ_API_KEY` | optional |
| `GROQ_MODEL` | optional |

Leave `NEXT_PUBLIC_SITE_URL` **unset** in production — email links are derived
from the request headers, and a stale value would point confirmation emails at
localhost.

After the first deploy, add the production URL to Supabase under
**Authentication → URL Configuration → Redirect URLs**, otherwise confirmation
and password-reset links will be rejected.

Netlify and Cloudflare Pages also work with their Next.js adapters. Anything
that only serves static files will not.

---

## Architecture

**Stats are rows, not columns.** `stat_definitions` maps `(sport, key)` to a
label; `player_stats` stores values against those keys. Adding cricket was an
`INSERT` — see `supabase/seed.sql`.

**Verification is a record, not a boolean.** `verifications` holds type, status,
evidence and reviewer. A badge is derived from an approved row, which is what
makes "users cannot edit their own verification" enforceable in RLS. There is no
update or delete policy on that table at all; approving is a service-role act.

**Safeguarding lives in the database.** `can_message(sender, recipient)` refuses
contact with an under-18 unless the sender holds an approved scout or
organization verification. It is checked when a conversation is created and
again on every message insert, so the rule holds even if the interface is
bypassed entirely. Public reads of player data go through the `public_players`
view, which computes age and exposes city/region only — raw date of birth and
coordinates never leave the server.

**Provenance is not optional.** Every stat and achievement carries
`source: 'self_reported' | 'verified'`, and `SourceTag` renders from that field.
A player's own write path is restricted to `self_reported` by RLS, so the only
route to a verified figure is a review.

**Notifications are written by triggers**, not by application code, so an event
cannot be missed by a code path that forgot to fire one. When a scout saves an
under-18 player, the notification is anonymised: the player learns a verified
club is interested, not which adult is watching them.

**Brand is data.** `lib/brand.ts` holds the name, tagline and pricing.

**Theme.** Tokens live in `app/globals.css`; an inline script in
`components/theme/theme-script.tsx` applies the stored choice before first paint.
The toggle holds no React state — the theme lives on `<html data-theme>` and CSS
decides which icon and label are visible, so the control is correct on the first
frame.

## Routes

| Route | Who | What |
| --- | --- | --- |
| `/`, `/pricing`, `/safety` | public | Marketing |
| `/login`, `/signup`, `/forgot-password`, `/reset-password` | public | Auth |
| `/p/[handle]` | public | Sports ID — the shareable profile |
| `/o/[slug]` | public | Opportunity detail and apply |
| `/onboarding` | signed in | Role-aware setup, 8 steps for players |
| `/home` | signed in | Feed, composer, profile score |
| `/discover` | signed in | Filtered player search |
| `/scouting` | scouts, clubs | Shortlists, statuses, private notes |
| `/opportunities`, `/opportunities/new` | signed in | Listings and applications |
| `/coach` | players | AI Coach, profile score, video analysis (beta) |
| `/messages`, `/messages/[id]` | signed in | Threads with safety banners |
| `/notifications` | signed in | Activity |
| `/settings` | signed in | Profile, verification requests |
| `/premium` | signed in | Plan detail |

`READY_ROUTES` in `lib/constants.ts` gates the navigation: an item whose page
does not exist renders inert instead of linking to a 404.

## Known gaps

- **Billing is not connected.** `/premium` says so rather than showing a
  checkout that cannot complete.
- **Video analysis is a labelled demo.** It reads duration, resolution and size
  from the file in the browser and checks them against upload guidance. It does
  not watch the footage and produces no assessment of play.
- **Verification approval is service-role only.** There is no admin UI yet;
  approve by updating the row in the Supabase dashboard.
- **Video thumbnails are not generated.** Clips fall back to a play control on a
  plain surface.

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |
