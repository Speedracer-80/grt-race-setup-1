# GRT Race Setup — Quick Race-Night Edition

A static, offline-capable website for dirt late model setup and scale information. It is designed for fast use on an iPad, phone, or computer.

## What changed

- **Quick Setup is now the home screen**: race info, four corners, live balance, and one short adjustment note.
- **Large race-night controls**: touch-sized fields, numeric keyboards, one-tap session and track-condition buttons.
- **Progressive detail**: tires, ride height, shocks, coilovers, geometry, alignment, and full session notes are still available under separate tabs.
- **Live calculations**: total weight; cross, left, and rear percentages; front and rear stagger.
- **Fast reuse**: use the most recent saved setup as the starting point for a new setup.
- **Automatic local draft**: entries are saved in the browser as you type.
- **Saved library**: search, sort, open, copy, delete, backup, and restore setups.
- **Offline/PWA support**: works after installation when the files have been loaded once.
- **Print view**: clean setup sheet for paper or PDF.

## Publish to the existing GitHub Pages repository

1. Back up existing setups from the current website using **Saved → Backup all** if that version has the button.
2. Open the `speedracer-80/grt-race-setup-1` repository on GitHub.
3. Upload **the contents of this folder** to the repository root, replacing files with the same names.
4. Commit the changes to the branch used by GitHub Pages (normally `main`).
5. Wait for GitHub Pages to deploy, then refresh the site. If the old design remains, hard-refresh the browser or remove and re-add the Home Screen app.
6. Import the backup under **Saved → Import**, if needed.

`index.html` must be at the repository root. Do not upload only the ZIP file.

## Data and backup

Setups remain on the device in browser `localStorage`; they are not uploaded to a server. Replacing the website files normally does not erase browser storage for the same URL. This edition also attempts to detect several storage keys used by earlier GRT versions. Because browser data can be cleared, use **Saved → Backup all** regularly.

## Calculations

- Total = LF + RF + LR + RR
- Cross % = (RF + LR) ÷ Total × 100
- Left % = (LF + LR) ÷ Total × 100
- Rear % = (LR + RR) ÷ Total × 100
- Front stagger = absolute difference between RF and LF circumference
- Rear stagger = absolute difference between RR and LR circumference

## Files

- `index.html` — page structure
- `styles.css` — responsive race-night design and print styles
- `app.js` — calculations, autosave, saved setups, import/export, migration
- `manifest.webmanifest` — installable app metadata
- `service-worker.js` — offline cache
- `icons/` — site and Home Screen icons
