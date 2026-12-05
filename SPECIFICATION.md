# ohanasikagawa Location-Aware Message Board

**Status:** Implementation baseline from user-approved core plan
**Revision date:** 2026-12-05
**Purpose:** Simple classroom prototype

## Product and audience

A private, responsive shared message board for approved users. It supports Japanese and English interface copy and is intended for an initial Kagawa classroom/community prototype. Use synthetic data until participant age, consent, and privacy requirements are confirmed.

## User roles

- **Pending user:** Can sign in and see that approval is required; cannot read or post.
- **Approved member:** Can read shared posts, create posts, delete their own posts, and optionally attach a self-entered approximate area label.
- **Administrator:** Can read the board, approve or disable accounts, and delete any post.

New accounts created through sign-up start pending. An administrator account is bootstrapped manually in Supabase.

## Core scope

- Supabase Auth email/password sign-up and sign-in.
- Express API verifies each bearer token with Supabase Auth and uses that same user's token for PostgreSQL requests under RLS.
- Approved users read shared posts and create posts as themselves.
- Members can switch between all shared posts and their own **My Messages** view.
- Members delete their own posts; administrators can delete any post.
- Administrators can approve/disable accounts.
- Responsive HTML/CSS/JavaScript served by Express, usable at phone and desktop sizes.
- Optional location is an approximate area label that the user types. No browser GPS request, exact coordinates, external geocoder, or background tracking is used. This is the privacy-safe fallback because no location service was approved and public Nominatim policy prohibits sending personal data.
- Data remains synthetic until age, consent, and classroom privacy requirements are resolved.

## Optional features deferred

- User-triggered English translation and summaries using OpenAI.
- Editing, replies, attachments, search, notifications, maps, and multiple boards.
- Automatic translation or AI processing.

## Acceptance criteria

- **AC01:** Pending and disabled accounts cannot read or create board posts; approved accounts can.
- **AC02:** An administrator can approve/disable accounts; only administrators can change account status.
- **AC03:** Approved users can create and read shared posts.
- **AC04:** A member can switch between all shared posts and a view filtered to their own posts.
- **AC05:** A member can delete only their own posts; an administrator can delete any post; no post-update policy exists.
- **AC06:** A post can omit location; an optional approximate, user-entered label is displayed without requesting browser GPS.
- **AC07:** Supabase credentials remain server-side; request identity is verified and database requests use the caller's token. No AI endpoint or AI processing is enabled in the core release.
- **AC08:** The interface supports phone and desktop layouts; user text is rendered as text, not HTML.

## Stack and deployment

- VS Code, Git, GitHub Copilot, GitHub.
- HTML, CSS, browser JavaScript.
- Node.js and Express.
- Supabase Auth and PostgreSQL.
- Render Web Service.
- OpenAI API is deferred; no OpenAI secret is requested or configured.

## Operational assumptions and limitations

- Email confirmation should be disabled for the classroom prototype or users must complete the confirmation flow before signing in.
- Public sign-up can be disabled in Supabase after test users are created; administrator-created users must be manually approved.
- RLS is the database enforcement layer. There is no anonymous policy and no post-update policy.
- Post deletion removes a row from the active database; provider backups may retain data under their own retention behavior.
- Location labels are user-supplied and not verified.
- No production deployment is performed by this implementation; Render/Supabase projects and credentials must be configured by the owner.
- AI is deliberately not implemented. If enabled later, its data handling and age/consent requirements must first be reviewed.
