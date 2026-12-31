# Bizzy Website Studio — R19 UI update

Use on the existing V9 R19 Lifetime GitHub Pages website. This is an update-only package; it does not replace your command catalog, APIs, premium configuration, or previous assets.

1. Back up the current `Ricoaye/bizzy-website` `index.html`.
2. Upload the archive's `index.html` to the root of the `main` branch, replacing the existing file.
3. Put `studio.css` inside the existing `assets/` folder (not an additional nested `assets/assets` folder). Commit both files together. Do not upload the ZIP itself.
4. Keep `assets/site-config.js`, `assets/public-config.js`, premium config, your logo, and all other files unchanged. The public home page login/dashboard links are set to your confirmed public Railway dashboard URL: `https://bizzy-dashboard-production.up.railway.app/`. If the domain changes in the future, update these explicit links in `index.html` and the configured dashboard URL in `assets/site-config.js`.
5. Wait for GitHub Pages deployment, then hard refresh `https://bizzybot.app/`. Check the login, Get access, command search, feature preview tabs, motion toggle, live statistics, and mobile navigation. Existing live statistics continue to depend on the configured public API. The website does not hold any OAuth secrets.

## Changes

New large-scale monochrome hero with the existing photo, dashboard-first CTA, visible Login with Discord button (mobile menu includes Dashboard), stronger chrome controls, cleaner stats and feature surfaces, updated R19 preview label, and preserved interactive preview, search, leaderboard, pricing, live statistics and motion preferences. The documented bot release remains V9 R19.

## Validation

DOM checks passed: all pre-existing element IDs were retained, all referenced assets were present in the R19 base plus this update, confirmed dashboard URL is used, and feature-preview/live-statistic hooks remain present. Local browser testing was attempted but the Chromium executable is unavailable. The live site was not modified. Review desktop and mobile after deploying.
