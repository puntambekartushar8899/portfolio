# Tushar Puntambekar, portfolio

The public site is `index.html`. The website editor is `/admin`: change the words on every slide with a live preview, publish, undo, read messages, track job applications, see visit counts, upload the CV.
The site works before the database is connected. Until then, the contact form opens the visitor's email app and `/admin` stays closed.

The CV is changed in the editor. Until then the site uses `assets/Tushar-Puntambekar-Data-Analyst-CV.pdf`.
The section order, the photo and the moving pictures are part of the design and are changed in the code.

For an AI assistant or another developer: `AGENTS.md` explains the whole website, `DESIGN.md` holds the design rules, and `llms.txt` holds the facts about Tushar as plain text.

The logo is in `assets/logo/`: blue and white versions, the tab icon, and PNG copies.

## 1. Put it on GitHub

1. Create a public repository and upload everything in this folder, keeping the folders as they are.
2. In the repository open Settings, Pages. Choose "Deploy from a branch", `main`, `/ (root)`, Save.

## 2. Create the database (Supabase)

1. Create a project at supabase.com. Choose a region in the EU.
2. SQL Editor: paste `supabase/migrations/20261224000000_portfolio.sql` and run it once.
3. Authentication: turn off new sign-ups, then under Users add the person who will use `/admin`, with an email and a strong password.
4. Edge Functions: create a function named exactly `contact`, paste `supabase/functions/contact/index.ts`, and turn off JWT verification for it, because visitors are not signed in.
5. In the secrets for Edge Functions, add `ALLOWED_ORIGIN` with your site's address and nothing after it, for example `https://your-name.github.io`.
6. Copy the project URL and the **publishable** key into `config.js` and upload it to GitHub.
   `usernames` there lets that person sign in with a short name. It must point to the same email as in step 3.
   Never put the secret key or any password in this repository, because everyone can read it.
7. Open `/admin` on your site, sign in, and scan the QR code with an authenticator app. The page then says "No access". That is expected.
8. SQL Editor: now give that person access, with their email in place of the example. Then sign in again.

   ```sql
   insert into public.admins select id from auth.users where email = 'you@example.com';
   ```

If the phone is lost: delete that person's row in the `admins` table, remove their second factor in Supabase, then repeat steps 7 and 8.

## 3. Get each message by email (Resend)

1. Create an account at resend.com with the address that should receive the messages, and create an API key.
2. In Supabase, open the secrets for Edge Functions and add:

   | Name | Value |
   |---|---|
   | `RESEND_API_KEY` | the key from Resend |
   | `NOTIFY_TO` | the address that receives messages |
   | `NOTIFY_FROM` | add after step 4, for example `Portfolio <hello@your-domain.ie>` |
   | `ALLOWED_ORIGIN` | change it to the new address after step 4, for example `https://your-domain.ie` |

Before the domain is verified in Resend, its test sender only delivers to your own Resend account address.

## 4. Connect the domain

The CV and the share picture already point to `www.tusharco.com`. If you use another address, change it in the CV file, in `llms.txt`, and near the top of `index.html`.

1. In GitHub, Settings, Pages, enter the custom domain and save.
2. At the domain company, add these records:

   | Type | Name | Value |
   |---|---|---|
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | your-github-name.github.io |
3. When GitHub shows the domain as checked, turn on "Enforce HTTPS".
4. In Resend, add the same domain and the records it shows you.

## Security

- The public page has no link to `/admin`. The address can still be guessed, so the lock is the sign-in, not the address.
- `/admin` needs a password and a code from your phone. The database checks both, and only for people listed in `admins`.
- Visitors can never read, change or delete messages, drafts, history, applications or visit counts.
- Visit counts are daily totals only. No cookies, addresses or visitor details are stored.
- Saved words are shown as plain text, so nothing typed or pasted can run as code.
- An old CV stays reachable at its own address after a new one is published. To remove it, delete the file in Supabase, Storage, `site`.
- The CV folder accepts only PDF files up to 5 MB, and only from people listed in `admins`.
- The contact function checks every field, drops messages from simple bots, and limits repeated messages: 3 from one email address and 20 in total every ten minutes.
- `ALLOWED_ORIGIN` stops the form being used from other websites. It does not stop a determined person sending messages by script, which is why the database also limits them.
- `/admin` signs out after 30 minutes without activity, also when a closed tab is opened again later.
- Pages only run scripts from your own site.
- `RESEND_API_KEY` and the Supabase secret key stay in Supabase. Never put them on GitHub.
- Turn on two-step sign-in for GitHub, Supabase, Resend and the domain company too.

## 5. Check it

Send yourself a message from the live site. It should appear in `/admin` and arrive by email.
If it is in `/admin` but not in your inbox, look at the function's logs in Supabase.
