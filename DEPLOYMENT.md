# Database and Deployment Setup

## 1. Supabase project and migration

1. Create a Supabase project and note its project URL and publishable/anon key. Do not use or provide a service-role key.
2. In Supabase, open **SQL Editor**, create a new query, and paste the full contents of `supabase/migrations/202612050001_initial_schema.sql`.
3. Run the query. It creates:
   - `profiles` for display names;
   - `account_access` for roles and pending/approved/disabled status;
   - `posts` for shared messages;
   - an Auth trigger that creates every new account as a pending member;
   - RLS policies and indexes.
4. In **Authentication → Settings**, configure the site's allowed redirect URLs. This app uses email/password through its own Express API. For a classroom test without email delivery, disable email confirmation; otherwise users must confirm email before signing in.
5. To disable public sign-up after creating test accounts, set `ALLOW_PUBLIC_SIGNUP=false` in Render and open **Authentication → Settings → User Signups** to disable new user sign-ups. Existing accounts can still sign in. The app hides the sign-up form and also rejects sign-up API requests.

### Bootstrap the first administrator and two test users

Use synthetic accounts only until participant requirements are resolved. Create accounts using the Supabase dashboard's **Authentication → Users → Add user**. Do not put passwords in SQL, Git, issues, or logs. The migration trigger creates pending profiles/access rows. After creating the administrator and two test users, run the following in SQL Editor, replacing the example emails with the accounts you created:

```sql
update public.account_access
set role = 'admin', status = 'approved'
where id = (
  select id from auth.users where email = 'teacher@example.test'
);

update public.account_access
set status = 'approved'
where id in (
  select id from auth.users
  where email in ('member-one@example.test', 'member-two@example.test')
);
```

Verify that each update reports one affected row. These email strings are account identifiers, not credentials. The app does not expose a service-role key or a public admin-bootstrap endpoint.

## 2. Local setup

From the project directory in PowerShell:

```powershell
Copy-Item .env.example .env
npm ci
npm run dev
```

Edit `.env` locally and set:

| Variable | Required | Meaning |
|---|---:|---|
| `SUPABASE_URL` | Yes | Supabase project URL, e.g. `https://<project-ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | Yes | Supabase publishable/anon key. It is not a service-role secret, but keep the environment file out of Git. |
| `ALLOW_PUBLIC_SIGNUP` | No | `true` by default for local testing. Set to `false` to hide and reject public registration. |
| `PORT` | No | Render supplies this automatically. Locally defaults to `3000`. |
| `NODE_ENV` | No | Set to `production` on Render; affects security headers and static caching. |

Open `http://localhost:3000`. The health endpoint is `http://localhost:3000/api/health`.

## 3. Render deployment

1. Push the repository to GitHub and create a Render **Web Service** from that repository.
2. Runtime: Node.
3. Build command: `npm ci`.
4. Start command: `npm start`.
5. Set `NODE_ENV=production` and `ALLOW_PUBLIC_SIGNUP=false` in Render environment variables after the test accounts are ready.
6. Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` from the Supabase project settings using Render's environment editor. Do not commit `.env` or paste secret values into logs or chat. No service-role key or OpenAI key is required.
7. Leave `PORT` to Render. The server listens on `process.env.PORT` and binds to `0.0.0.0`.
8. Configure Supabase Auth site URL/redirect settings for the final HTTPS Render URL. Test sign-in only after the Render deploy is live.

The app's location area is manually entered; there is no geocoder integration. AI routes are not implemented. No Render deployment has been performed or verified by this repository change.

## 4. Troubleshooting

- **Startup says Supabase variables are missing:** confirm both required variable names are set in Render and redeploy; never paste values into diagnostic output.
- **Build fails at `npm ci`:** check that `package-lock.json` is committed and Node is version 20 or later; share only sanitized logs.
- **API returns 401:** sign out/in and verify the Supabase project URL and Auth configuration.
- **API returns 403 pending:** check `account_access.status`; new accounts default to pending.
- **Admin panel is missing:** verify the account has `role='admin'` and `status='approved'`.
- **Post queries fail:** apply the migration and inspect RLS policy/grant errors in Supabase logs without sharing tokens or private rows.
- **Render says no open port:** confirm the start command runs `npm start`; the process binds to `0.0.0.0` and uses Render's `PORT`.

When requesting support, include expected behavior, actual behavior, reproduction steps, and sanitized logs only. Do not share passwords, access tokens, `.env`, or secret keys.
