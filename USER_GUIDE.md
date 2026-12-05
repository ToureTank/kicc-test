# User Guide

## Sign in

Open the application URL and enter the email and password for an approved account. New accounts are pending until an administrator approves them.

If self-sign-up is enabled in Supabase, use **Create account** and provide a display name, email, and password. A pending account can sign in to check approval but cannot read or post. For a classroom deployment, the teacher may disable public sign-up and create accounts from the Supabase dashboard instead.

## Read and write posts

- **All messages** shows up to the 100 most recent shared posts. **My Messages** shows up to the 100 most recent posts you authored.
- Enter a message (up to 2,000 characters) and choose **Post message**.
- Posts are shared with all approved users.
- Your own posts have a **Delete** action. Deletion removes the post from the active database.
- The optional area field accepts a broad label you type yourself (up to 80 characters), such as a town. Do not enter a home address or exact location.
- The application does not request browser GPS permission and does not send location to a geocoder.

## Administrator tasks

Administrators see **Account approvals**:

- Approve pending accounts to grant board access.
- Disable accounts to remove board access.
- Re-enable disabled accounts.
- Administrators can delete any post; members can delete only their own posts.

The first administrator must be configured by the project owner in Supabase SQL Editor. Do not share administrator credentials.

## Privacy and limitations

- Only approved accounts can read or post.
- The interface has English and Japanese choices; user-written messages are not translated.
- AI translation and summaries are not available in this release.
- Use synthetic test content until classroom age, consent, and privacy expectations are settled.
