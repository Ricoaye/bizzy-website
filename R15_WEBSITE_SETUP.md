# Bizzy Website R15 — GitHub Pages update

This is a website-only update for the existing Bizzy public website repository (Ricoaye/bizzy-website, https://bizzybot.app), based on the Obsidian Motion black-and-white website. It is NOT a bot update for 00-all-n1/Bizzy_V2.

## Install
1. Back up your current web source, especially any custom edits. Extract the ZIP.
2. Merge the contents into the existing website repository root: index.html, commands.html, leaderboards.html and assets/. Replace matching update files; do not upload the ZIP file itself or a nested enclosing folder.
3. Keep the existing assets/logo.webp, assets/site-config.js (invite/support/dashboard links), assets/favicon.svg, .nojekyll, CNAME, other pages, hosting configuration and GitHub Pages settings. They are not replaced by this update. The existing logo is referenced by the new leaderboard page. If the prior Obsidian theme has not been installed, obtain assets/logo.webp from that site's original package first.
4. Commit to main. The public site can display documentation and an honest disconnected state immediately. No changes to your bot files are required if the verified complete R15 bot is already deployed.

## Connect real bot data
In the existing Railway BOT service (not the database or separate dashboard), keep existing variables and set:
BIZZY_PUBLIC_WEB=YES
BIZZY_PUBLIC_ORIGINS=https://bizzybot.app
If you also serve the site at www.bizzybot.app or ricoaye.github.io, append only the actual origins, separated by commas. Origins must be HTTPS and have no paths.

Configure a public domain for that BOT service, routed to the injected PORT used by the app. If PORT is absent the code uses BIZZY_PUBLIC_PORT (default 8080). Do not expose PostgreSQL or add secrets to the public website. Redeploy and check the runtime log for the public API listening message. Open https://YOUR-BOT-RAILWAY-DOMAIN/api/v1/stats; it should return an online JSON snapshot when the bot is connected.

Edit assets/public-config.js in the WEBSITE repository and enter your actual Railway HTTPS origin in apiBaseUrl, without an endpoint path. Example:
window.BIZZY_PUBLIC_CONFIG = { apiBaseUrl: "https://YOUR-BOT-SERVICE.up.railway.app" };
Commit. This value is intentionally blank in the ZIP, because the actual bot domain is not known. Keep it blank until the API is configured; the page then shows Not connected, not fake statistics. No secrets belong in this file.

## Public boards
Actual server owner: ,webboard enable My Community
Member (explicit voluntary consent): ,webboard join My Alias
Withdraw: ,webboard leave
Owner disables board and clears consent: ,webboard disable

Use your actual configured prefix. The API does not automatically publish member names or avatars. Joining publishes recorded historical activity under the chosen alias. The browser does not persist public leaderboard responses. It clears stale or failed results; withdrawn consent is reflected on the next successful refresh, or immediately after manual refresh. Refresh interval is 30 seconds for bot statistics, 60 seconds for public boards; background polling is paused. Discord leaderboard panels keep their existing 15-minute refresh.
Public board metrics: messages, voice, stream and camera; periods today (UTC), 7d, 30d and all. Up to 50 ranked opted-in members. No demo data or fake totals in production.

## Verification
The prior R13 command directory was updated from actual R14 and R15 source and release documentation: 584 documented command routes, 330 publicly documented roots, 21 categories. All 59 newly documented routes were statically validated against source decorators. The existing catalogue and legacy help examples were retained except for updated command details; actual runtime checks remain authoritative.
JavaScript syntax, HTML local references, unique IDs, category counts and mock API logic tests passed. Mock cases: unconfigured, connected, stale, HTTP errors, empty board list, no consenting ranked members, metric/period/community selection, literal alias text and no credential transmission. Browser visual regression testing could not run because the local Chromium executable was missing. No live Railway or GitHub deployment was made, and real domain connectivity is unverified.
