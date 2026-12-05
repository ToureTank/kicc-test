# ohanasikagawa

A simple, private classroom message board for approved users. It uses HTML/CSS/JavaScript, Node.js/Express, Supabase Auth/PostgreSQL, and Render.

Core features include pending account approval, shared text posts, ownership-based deletion, administrator moderation, and an optional user-entered approximate area label. GPS access and external geocoding are not used. AI translation and summaries are intentionally deferred.

## Quick start

Requirements: Node.js 20 or later and a Supabase project.

1. Apply [`supabase/migrations/202612050001_initial_schema.sql`](supabase/migrations/202612050001_initial_schema.sql) in the Supabase SQL Editor.
2. Copy `.env.example` to `.env` and set `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
3. Install and start:

   ```powershell
   npm ci
   npm run dev
   ```

4. Open `http://localhost:3000`.

The app listens on `0.0.0.0` and uses Render's `PORT` environment variable when deployed. It never uses a Supabase service-role key. See [DEPLOYMENT.md](DEPLOYMENT.md) for user setup and hosting.

## Commands

| Command | Purpose |
|---|---|
| `npm start` | Start the production server |
| `npm run dev` | Start with Node's watch mode |
| `npm test` | Run automated API and migration checks |
| `npm run check` | Syntax-check application scripts |

## Documentation

- [USER_GUIDE.md](USER_GUIDE.md) — member and administrator instructions
- [DEPLOYMENT.md](DEPLOYMENT.md) — Supabase and Render setup
- [TEST_REPORT.md](TEST_REPORT.md) — evidence and untested cases
- [SPECIFICATION.md](SPECIFICATION.md) — current implementation baseline

This is a classroom prototype. Use synthetic data until participant age, consent, and privacy requirements are agreed.
