# Bizzy R20 website update

Update-only files for the existing R19 GitHub Pages website. Merge these files
into the website repository root, keeping every other existing file. The
website can be installed first; it works with the old public API.

## Website changes

- A compact network overview right below the hero: real authorized server
  count, summed server memberships (not unique people), visible command-route
  count when supplied by the API, gateway latency, uptime and sample status.
- A live, scrollable community strip. Only servers with explicit showcase
  consent appear. The animation pauses on hover/focus; the pause button and
  the existing global motion setting/reduced-motion preference are respected.
  Empty, disconnected, malformed and stale responses do not show sample data.
- Two-column command reference cards, one column on narrow screens. Existing
  copy, details, deep links, alias search, prefix, pagination and permission
  filters remain. New exact requirement and plan filters use documented
  metadata (not inferred paid-only access).
- 618 documented routes (336 documented roots) based on the existing R19
  reference plus four confirmed R20 commands. Actual registered command count
  is separate and shown only when supplied by the API. The optional showcase
  command is in the setup guide, not counted in the R20 base catalog.
- R20 setup guides, release history, text-only permit command preview and management section.
- Existing website brand, premium purchase configuration, leaderboard
  behavior, dashboard URLs, and authentication are unchanged.

## 1. Website first — GitHub Pages

1. Back up the existing website repository.
2. Extract the website update and upload its files to your **website
   repository root**, keeping the relative assets folder structure.
3. Keep your existing `CNAME`, `assets/site-config.js`, logo,
   `premium.html`,`assets/lifetime-config.js` and other files not included.
4. The included `assets/public-config.js` points to
   `https://api.bizzybot.app`, the public Railway bot API domain you supplied.
   If you use a different API origin, edit that one public value. Blank
   disables the live connection. Never place credentials in these files.
5. Commit and let GitHub Pages rebuild. Test the homepage, Commands, Setup,
   Changelog, Leaderboards and Pricing links.

If the existing bot API is enabled, the current server count, memberships,
latency and uptime already work. Older API responses do not include
`commands` or `showcase`: the live command count stays blank and the
community strip explains that the optional add-on is needed. The static
command-directory count remains available.

## 2. Optional bot API add-on — Railway, after the website

The separate API add-on is for **Bizzy R20's bot/API Railway service**.
Do not upload it into your website or dashboard repository. It reuses the
existing 30-second stats heartbeat; no new HTTP route or bot dependency.
The bot DB migration automatically creates a separate showcase-consent table.
See the add-on's own setup notes.

On the bot service, check that these existing variables are configured:
```env
BIZZY_PUBLIC_WEB=YES
BIZZY_PUBLIC_ORIGINS=https://bizzybot.app
```
If you intentionally serve your site from other origins, preserve the valid
comma-separated origin list rather than replacing it.

Check the API endpoint at `https://api.bizzybot.app/api/v1/stats`; opening the
root URL alone is not a health test. When online it should return JSON with
status, servers, memberships, latency_ms and sampled_at. After the add-on,
`commands` and `showcase` can also be present.

Server owner commands after add-on installation (adjust your configured prefix):
```text
,webshowcase status
,webshowcase enable My public community
,webshowcase disable
```
Publication is separate from leaderboard consent. The chosen label, member
count, server icon if present (Discord CDN URL contains the server ID), and
verified Premium status are public. No members, private channels, invites,
or Discord login credentials are included. Up to 40 currently consenting
authorized communities are shown. Consent is removed from subsequent cached
snapshots; browsers refresh approximately every 30 seconds and reject samples
older than 90 seconds.

## Review and testing

Node syntax checks passed on changed JS files. Automated mock-DOM checks
covered current/legacy/stale/invalid stats responses, the 618 unique records,
alias search, command details and access/plan filters. The local Chromium
binary was unavailable, so full visual browser rendering, actual scrolling,
clipboard browser behavior, and live Railway integration were not verified.
Review the deployed site on desktop/mobile before treating the changes as
production tested. No production repository was changed automatically.
