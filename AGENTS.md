# Guide for AI assistants and developers

Read this first, then `DESIGN.md` for the design rules and `README.md` for the setup. `llms.txt` holds the facts about Tushar.

## What this is

The portfolio website of Tushar Puntambekar, a data analyst in Dublin who is looking for a job in Ireland. It has two parts:

- **Public site:** `index.html`, one page of full-screen slides.
- **Editor:** `admin/index.html`, where Tushar changes the words, publishes, reads messages, tracks job applications and sees visit counts.

It is plain HTML, CSS and JavaScript on GitHub Pages. **There is no build step, framework or package install:** the files here are the source, so edit them directly. Data is in Supabase and email goes through Resend. The public page works without the database.

## Files

| File | What it does |
|---|---|
| `index.html` | the public page with the original words, readable without JavaScript |
| `config.js` | Supabase address, publishable key and the sign-in short name. Public, so never a secret |
| `assets/content.js` | every editable word with its original text (`defaults`), and how it is placed on the page (`build`, `page`) |
| `assets/backend.js` | loads the published words, sends the contact form |
| `assets/site.js` | slides, menu, Amazon and project pictures, contact popup, preview mode |
| `assets/start.js` | keeps the first screen dark until the film is ready |
| `assets/film.js`, `assets/data.js` | the three intro films and their data |
| `assets/visits.js` | anonymous daily counts |
| `assets/site.css` | all styles of the public page |
| `assets/admin.js`, `assets/admin.css` | the editor: sign-in, menu, slide editors, messages, live preview |
| `assets/store.js` | saving, drafts, publishing, history and undo |
| `assets/part-jobs.*`, `part-visits.*`, `part-tools.js` | Applications; Visits and Site check; Find, Backup and Account |
| `assets/supabase.js` | the official supabase-js 2.120.0 file, unchanged. Do not edit |
| `supabase/migrations/` | tables, access rules and limits |
| `supabase/functions/contact/` | receives the contact form |

## How the words reach the page

1. `index.html` already contains the original words.
2. `backend.js` loads `settings.content` from the database and merges it over `defaults`.
3. `site.js` calls `Content.build` for each section and `Content.page` for the intro and footer, then splits the sections into slides.
4. The editor changes a draft (`drafts`). Publish copies it to `settings`. Both go through the database function `save_site`, which saves everything or nothing and refuses an old version.
5. The live preview is the real page in a frame at `?preview`, sent the draft by `postMessage`.

**Published words win over the files.** After the site is live, change words in the editor, not in the code.

## Keep these the same

If an original word or fact changes in the code, change it in all of these: `index.html`, `defaults` in `assets/content.js`, `llms.txt`, and the `application/ld+json` block in `index.html`. When only the published words change in the editor, `llms.txt` and that block still need updating by hand.

## Common changes

- **A word, degree, skill or link:** use the editor.
- **A new editable field:** add it to `defaults` and to `build` or `page` in `content.js`, then to `SLIDES` in `admin.js`.
- **The CV:** upload it in the editor. The original is `assets/Tushar-Puntambekar-Data-Analyst-CV.pdf`.
- **A moving picture:** `DRAW` in `site.js` for projects, `PICTURES` for Amazon. Their numbers are drawn in code and must match the words beside them.
- **The intro film:** `numbers`, `answer` and `dublin` are in `film.js`. The live one is chosen under Design in the editor. The portrait is part of the film, so a new photo also needs a new mask, the image inside `film.js`.
- **A new editor page:** call `Admin.add({ id, name, group, render })` in a new `part-*.js` file and load it in `admin/index.html`.
- **A database change:** add a new migration file. Never edit one that has already been run.

## Rules that must not be broken

- No secret key, password or token in this repository. Only the publishable key may be in `config.js`.
- No link to or mention of the editor on the public page or in `llms.txt`.
- Saved text goes on the page with `textContent` only, never `innerHTML`. Links must pass `Content.https`.
- Keep the Content-Security-Policy tag in both HTML files. No inline scripts and no scripts from other sites.
- Every new table has row level security on, with access through `is_admin()`. That needs the password and the phone code.
- Do not remove the unchosen options: the other two films and the simple Projects slide are kept on purpose.
- Do not draw or add the Amazon logo. It is a trademark.
- Never invent facts, numbers, employers or testimonials.

## Check before finishing

1. Serve the folder, for example `python3 -m http.server`, and open it. Opening the file directly is not enough.
2. Look at 320, 390, 820, 1366 and 1920 pixels wide, and at a phone held sideways. One slide per screen, nothing cut off, no sideways scroll.
3. No errors in the browser console, including Content-Security-Policy messages.
4. The menu, contact popup, CV download and keyboard work, also with reduced motion on.
5. If saving or access changed: a visitor, and someone with only the password, must still be refused.
