# Bizzy — public bot website (V7 R13)

This package is the full static marketing website **plus** your existing command directory. It does not replace the Python Discord bot, Railway service, OAuth dashboard, or database. It is designed for GitHub Pages and can also run on any ordinary static host.

## Publish with GitHub Pages

1. Extract the ZIP locally. It contains `index.html`, `commands.html`, `assets/`, and `.nojekyll`.
2. Use your separate **website** repository, not the live Railway bot repository. Back up the existing website first, especially any customized `assets/site-config.js`.
3. In GitHub, open that repository's **Code** tab. Choose **Add file → Upload files**. Upload the extracted files and the entire assets folder at the repository root (not the ZIP or a containing folder). Commit the changes to the configured publishing branch. The new index.html becomes the landing page, and commands.html is the command directory.
4. In **Settings → Pages**, select **Deploy from a branch**, `main`, `/(root)` and Save if not already configured.
5. After Pages succeeds, open the exact published URL shown there.

Existing command-directory bookmarks using the old root hash should be changed to the new `commands.html` URL (for example, `commands.html#command/antinuke`). The homepage also redirects the legacy command, category, commands, guides, permissions, and changelog hash routes to their equivalent command-directory pages.

## Connect your invite, support, dashboard, status and legal pages

Edit `assets/site-config.js`. Fill in only official public HTTPS URLs. The site hides blank or invalid links rather than sending visitors to an unrelated destination. Example field names:

- `inviteUrl`: actual Discord installation URL for your application (after authorization).
- `supportUrl`: official support server invite or support website.
- `dashboardUrl`: your deployed Railway OAuth dashboard homepage, if you run it.
- `statusUrl`: your actual public status endpoint/page, if you have one.
- `termsUrl`, `privacyUrl`: published Bizzy Terms and Privacy pages.

Do not put tokens, OAuth client secrets, license keys, or database credentials anywhere in this repository. GitHub Pages files are public. The homepage cannot install or configure the bot, activate licenses, process payment, or fetch private bot state. Bizzy's actual bot-owner authorization remains required. No fake server/user/uptime counters are shown.

## Preview and edit

Double-click `index.html`, or run `python -m http.server 8765` in the extracted website directory and open http://localhost:8765. Running a local HTTP server is recommended for testing the copy buttons.

- `index.html`: homepage, features, Premium access, setup and FAQ.
- `commands.html`: searchable documentation, setup guides, permissions and changelog.
- `assets/home.css`, `assets/home.js`: landing page design and interactivity.
- `assets/styles.css`, `assets/app.js`: command directory design and interactions.
- `assets/catalog.js`: existing offline-generated R13 command metadata (525 routes, 317 documented roots and 21 categories).
- `assets/guides.js`: setup and release content.
- `assets/site-config.js`: optional public links.
- `.nojekyll`: disables Jekyll processing for static deployment.

All asset paths are relative; no build step, API key, Python backend or npm dependencies are required on the published site. The command directory begins with comma as your requested prefix, but the visitor can change it. The public directory excludes global bot-owner/license management operations and hidden commands. Some access labels are conditional; actual Discord permissions and configured checks still govern every action.

This is a new public landing site, not a live Discord server dashboard. No pricing, customer count, service availability, official invite or support URL has been assumed.
