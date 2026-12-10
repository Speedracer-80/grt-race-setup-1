# GRT Race Setup Website

A responsive, offline-capable website built from the **Unified Track Setup and Scale Sheet** workbook.

## Features

- Race details, corner weights and baseline setup
- Automatic total, crossweight, left-side and rear percentages
- Coilover, shock, bar and geometry settings
- Tire pressures, rollout, alignment and automatic stagger
- Practice, heat and feature notes
- Local draft saving and a searchable setup library
- JSON backup/import and print-friendly sheets
- Responsive iPad, tablet, phone and desktop layout
- Progressive Web App support for offline use after first load

## Open it locally

Double-click `index.html`. Most features work immediately. For offline installation and the Home Screen experience, use a web host as described below.

## Publish it as a website

Upload the entire extracted folder to any HTTPS static web host. Keep the file and folder names unchanged. Common options include GitHub Pages, Netlify, Cloudflare Pages, or an existing company web server.

The site entry point is `index.html`; it requires no database and no build process.

## Add it to an iPad Home Screen

1. Publish the folder to an HTTPS website.
2. Open the site in Safari on the iPad.
3. Tap **Share**.
4. Tap **Add to Home Screen**.
5. Launch **GRT Setup** from its icon.

## Data and backups

Setups are stored in the browser on the current device. They are not automatically synced to Excel or another device. Use **Saved Setups → Backup all** regularly. Use **Import backup** to restore or move that JSON file to another device.
