# Morris Racing — Driver & Car Profiles Update (v3)

This update lets one signed-in account manage multiple **driver profiles** and **car profiles**. Every setup is saved under the selected driver and car, while Supabase Row Level Security keeps all drivers, cars, and setups private to the signed-in account.

## What changed

- Separate driver profiles inside each account
- Separate car profiles for multiple race cars
- Required Driver and Car selectors on every newly saved setup
- Profile management: add, edit, archive, and restore
- Saved setups grouped alphabetically by track
- Saved library filters for driver and car
- Quick Setup now contains Tires, Adjustments Made, and Race Notes
- Springs and shocks removed from the Quick Setup screen
- Existing spring/shock values in older saved records are preserved when an old setup is opened and saved
- JSON export/import now includes drivers, cars, and setups
- Existing setups remain available and can be assigned by opening them, selecting a driver and car, and saving

## Required one-time database upgrade

The website files alone are not enough. Before using the new Profiles screen:

1. Open the existing Supabase project.
2. Go to **SQL Editor → New query**.
3. Open `supabase-driver-car-upgrade.sql` from this package.
4. Copy the entire file into the SQL Editor.
5. Select **Run**.

The script is safe to run on the existing project. It:

- creates private `drivers` and `cars` tables;
- adds `driver_id` and `car_id` to `setups` without deleting old rows;
- adds indexes and account-based Row Level Security policies; and
- prevents a setup from linking to a driver or car owned by another account.

`supabase-schema.sql` contains the same v3 schema and can be used for a new project.

## Publish the website update

### Existing GitHub Pages site

1. Keep the working `config.js` already in the repository. **Do not replace it with placeholder values.**
2. Upload the contents of this package to the repository root.
3. Commit the changes to the branch used by GitHub Pages.
4. Wait for Pages to deploy.
5. Close and reopen the Home Screen app on the iPad. If the old screen remains, refresh Safari once or remove and re-add the Home Screen icon.

This package intentionally contains `config.example.js` instead of `config.js`, so uploading it does not overwrite the site's existing Supabase connection.

### New deployment

1. Rename `config.example.js` to `config.js`.
2. Put the Supabase Project URL and publishable/anon key into `config.js`.
3. Run `supabase-schema.sql` in Supabase.
4. Set the Supabase Site URL and Redirect URL to the exact GitHub Pages address.
5. Upload all website files to the repository root and enable GitHub Pages.

Never place a Supabase `service_role` key in the website.

## First-use flow

1. Log in.
2. Open **Profiles**.
3. Add at least one driver.
4. Add each race car as a separate car profile.
5. Open **Quick**, choose the driver and car, then enter the race setup.
6. Save it to the account.
7. Open **Saved** to see setups grouped by track and optionally filter by driver or car.

Profiles can be archived instead of deleted so historical setup links remain intact.

## Existing setup migration

Old setup rows are not changed or deleted by the SQL upgrade. They initially appear as **Unassigned driver** and **Unassigned car**.

To assign one:

1. Open the setup from **Saved**.
2. Choose its driver and car.
3. Select **Save to my account**.

## Backup behavior

**Export my setups** now downloads one JSON file containing:

- `drivers`
- `cars`
- `setups`

Import recreates missing profiles and remaps setup links into the currently signed-in account. Older setup-only backups still import; if they do not contain profile names, assign their driver and car after import.

## Privacy and isolation

- Every driver, car, and setup row carries the authenticated Supabase `user_id`.
- Row Level Security limits reads and changes to rows owned by that account.
- Setup policies verify that linked driver and car records belong to the same signed-in account.
- Only the temporary sign-in session and the last selected profile IDs are stored in browser storage; setup records remain in Supabase.

## Package files

- `index.html` — updated account app UI
- `styles.css` — iPad/phone/computer layout, profile manager, and track groups
- `app.js` — authentication, profiles, setup storage, grouping, filters, import/export
- `supabase-driver-car-upgrade.sql` — upgrade for the existing database
- `supabase-schema.sql` — complete v3 schema for a new database
- `config.example.js` — connection template; preserve the live site's `config.js`
- `service-worker.js` — v3 website-shell cache
- `manifest.webmanifest` and `icons/` — Home Screen app assets
