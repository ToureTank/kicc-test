# Test Report

**Status:** Local automated checks completed; Supabase-backed manual verification remains pending.
**Environment:** Node.js v26.13.1 on Windows; no Supabase or Render project credentials were supplied.

## Acceptance criteria evidence

| Criterion | Status | Evidence |
|---|---|---|
| AC01 — Pending/disabled users are blocked; approved users can access the board | Not Tested (live Supabase) | Automated API tests confirm mocked pending/disabled requests return 403. Real RLS/token behavior needs a configured project. |
| AC02 — Administrator can approve/disable accounts | Not Tested | Requires a bootstrapped administrator and Supabase-backed manual test. |
| AC03 — Approved users create/read shared posts | Not Tested (live Supabase) | Automated API test creates a post with a mocked client and checks the caller ID is used; sharing between real users requires Supabase. |
| AC04 — My Messages view filters the member's posts | Partially Tested | Automated API test confirms the `mine` scope filters by the verified user's ID. Manual browser comparison remains pending. |
| AC05 — Ownership deletion and admin deletion; no post-update policy | Not Tested (live Supabase) | Automated fake-client ownership tests and migration assertions pass; real RLS and administrator deletion need Supabase. |
| AC06 — Optional approximate user-entered area label; no GPS | Not Tested (manual browser) | UI and API field are implemented; manual responsive interaction has not been performed. |
| AC07 — Server verifies tokens and uses caller token; no browser secrets; AI deferred | Partially Tested | Automated test checks invalid tokens get 401 and caller token is passed to database client. `/api/config` test confirms credentials are not returned. No real Supabase token was available; no AI routes/dependency/key are included. |
| AC08 — Responsive layout and safe text rendering | Partially Tested | Automated test confirms post text is assigned via `textContent`; CSS contains responsive breakpoints. Actual phone/desktop visual test remains pending. |

## Completed local checks

- `npm test` — 13 tests passed, 0 failed.
- `npm run check` — passed for server, routes, middleware, and browser scripts.
- `npm audit` — 0 vulnerabilities reported.
- Local HTTP smoke test — `/api/health`, `/api/config`, and `/` each returned HTTP 200 with Content-Security-Policy set.
- `npm run dev` with valid Supabase settings, Supabase Auth, migration execution, browser sign-in, actual RLS, and Render deployment — Not Tested.

## Planned manual checklist

- Signed-out requests cannot read shared posts.
- Pending and disabled test accounts cannot read or post.
- Two approved test accounts can see the same post.
- The **My Messages** filter shows only the current member's authored posts.
- Each member can delete their own post; deletion of another member's post is denied; an administrator can delete either.
- Blank/oversized input is rejected.
- HTML-like message text displays literally and does not execute.
- Optional typed area label is saved and displayed; omitting it works.
- Check layout at about 360px and 1280px.
- Confirm AI controls/routes are absent.

Update this report only with results actually observed. Do not enter credentials or private test messages here.
