# Morris Racing — Account & Cloud Setup Edition

This version requires each racer to create an account and log in. Setups are stored in that user's private cloud account rather than in browser `localStorage` on one device.

## What changed

- Email/password account creation and login
- Password-reset email
- Required authentication before the setup screens open
- Private cloud setup library per user
- Save, update, copy, search, delete, import, and export
- Automatic cloud save after changes to an already-saved setup
- Fast Quick Mode: gear, tires/compounds, tire pressures, springs, shocks, and notes
- Optional details: weights, percentages, rollout/stagger, ride heights, alignment, and rear geometry
- Purple, yellow, orange, and black Morris Racing theme
- Responsive iPad, phone, and computer layout
- No setup records are written to browser `localStorage`

GitHub Pages can host the website, but it cannot provide account databases by itself. This package uses **Supabase** for account login and private cloud storage. A free Supabase project is enough to start.

---

## One-time cloud setup

### 1. Create the Supabase project

1. Go to <https://supabase.com> and create/sign in to an account.
2. Select **New project**.
3. Name it `Morris Racing`.
4. Create a strong database password and keep it somewhere safe.
5. Choose the closest region and create the project.

### 2. Create the private setup table

1. In the Supabase dashboard, open **SQL Editor**.
2. Select **New query**.
3. Open `supabase-schema.sql` from this package.
4. Copy the whole file into the SQL Editor.
5. Select **Run**.

The SQL turns on Row Level Security. Each logged-in user can only read and change rows whose `user_id` matches that account.

### 3. Connect the website

1. In Supabase, open **Project Settings → API**.
2. Copy the **Project URL**.
3. Copy the **anon/public key** (or the newer publishable key if that is what the dashboard displays).
4. Open `config.js` in a text editor.
5. Replace the two placeholder values:

```js
window.MORRIS_CONFIG = {
  SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
  SUPABASE_ANON_KEY: "YOUR-ANON-OR-PUBLISHABLE-KEY"
};
```

The anon/public key is intended to be used by a website. **Never** put a `service_role` key in this file.

### 4. Allow the GitHub Pages address

In Supabase:

1. Open **Authentication → URL Configuration**.
2. Set **Site URL** to your exact live website address, for example:
   `https://speedracer-80.github.io/grt-race-setup-1/`
3. Add the same address under **Redirect URLs**.
4. Save.
5. Open **Authentication → Providers → Email** and confirm the Email provider is enabled.

You may leave **Confirm email** enabled for better account security. New users will need to select the link Supabase emails them before their first login.

---

## Publish the update on GitHub Pages

### Preserve old setups first

Before replacing the old website, open the old version and use **Saved → Backup all**. The new version can upload that JSON backup into the signed-in account.

### Replace the website files

1. Open the GitHub repository that publishes the website.
2. Upload **all files inside this folder** to the repository's main level, including the `icons` folder.
3. Make sure `index.html` is directly visible at the repository's top level.
4. Commit the changes to `main`.
5. In **Settings → Pages**, use **Deploy from a branch**, `main`, and `/ (root)`.
6. Wait for the Pages deployment to finish, then refresh the website.

If the old version remains on an iPad, close it completely and reopen it. If needed, remove the old Home Screen icon and add the website to the Home Screen again.

### If the old repository no longer exists

Create a new public repository, upload these files at the main level, and enable GitHub Pages from `main` and `/ (root)`. Then update the Site URL and Redirect URL in Supabase to the new Pages address.

---

## First-use test

1. Open the live website in a private/incognito window.
2. Select **Create account**.
3. Enter an email and password.
4. Confirm the email if confirmation is enabled.
5. Log in.
6. Create a setup and select **Save to my account**.
7. Log out.
8. Log in on a second browser or device.
9. Open **Saved** and confirm the setup appears.
10. Verify that a different account cannot see the first account's setup.

## Import old backups

1. Log in to the new website.
2. Open **Saved**.
3. Select **Import backup**.
4. Choose the JSON file created by the old website's **Backup all** button.
5. Imported setups are written to the currently signed-in account.

Because older packages may have used slightly different JSON layouts, check imported fields after upload. The importer preserves the original data object even when some old field names do not map to the newest Quick Mode controls.

## Data and security notes

- Setup records live in the Supabase database, tied to the authenticated user's ID.
- The browser only keeps the temporary Supabase sign-in session required to remain logged in; it does not keep setup records in `localStorage`.
- Row Level Security policies are in `supabase-schema.sql`.
- The static website shell may be cached for faster loading, but account setup records are fetched from the cloud after login.
- Internet access is required to log in and read or save cloud setups.
- Use **Saved → Export my setups** periodically for an extra personal backup.

## Package files

- `index.html` — login screen and app pages
- `styles.css` — responsive Morris Racing design
- `app.js` — authentication, calculations, and cloud setup library
- `config.js` — your Supabase connection values
- `supabase-schema.sql` — private database table and access policies
- `manifest.webmanifest` — iPad/Home Screen app information
- `service-worker.js` — website-shell cache
- `icons/` — Morris Racing app icons
