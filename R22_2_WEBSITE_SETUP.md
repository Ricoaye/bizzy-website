# Bizzy R22.2 — website update only

This patch updates the existing R20/R22 public static website to advertise the R22 arcade and R22.2 standalone giveaways. It does not install or depend on R22.3 chrome emojis.

## Install

1. Back up the current public website repository.
2. Extract this ZIP. Copy its contents into the root of the existing bizzybot.app website repository, preserving the assets/ directory. Replace matching files; leave every other existing file in place.
3. Commit and redeploy using the public website's existing hosting workflow.
4. Open the homepage and command reference; hard refresh if your browser uses cached assets. Try the example giveaway's Open/Ended switches and an arcade game's Copy and Details controls.

Do not upload this patch to the bot/API or dashboard Railway service. It does not change Railway, Cloudflare, DNS, OAuth, or any database settings. Existing public API and site configuration files, dashboard links, legal pages, ranking pages, and pricing pages should remain intact.

## What's included

- Homepage Community section with example R22.2 giveaway graphics and a selectable 12-game Arcade Studio command explorer.
- Updated command catalog and guides for the R22.2 giveaway panel, commands, and changelog.
- Scoped responsive styles and client-side preview controls.
- Sample giveaway graphics illustrate the design only; they are not live giveaways. Arcade commands launch games inside Discord, not in the website.

## Verification

JavaScript syntax, catalog consistency, HTML local asset references, image integrity, and simulated DOM interactions for the two giveaway states and twelve game selectors were checked. A browser render/clipboard test could not run because the local Chromium executable was unavailable. Production DNS, OAuth, hosting deployment and live API connectivity have not been tested or changed.
