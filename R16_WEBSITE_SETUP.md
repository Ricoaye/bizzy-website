# Bizzy — R16 website update
This is an update-only overlay for the R15 GitHub Pages website. It is independent of the Python Discord bot. The full R15 website must already be in place.

## What changed
- R16 homepage feature section: Voice Leveling V2 and Voice Logs V4.
- New Activity preview, featured commands, release labels, setup guides and changelog.
- 605 documented command routes (584 unchanged R15 routes + 21 R16 routes); 332 documented roots across 21 categories. The tested bot registers 335 root commands, including non-public commands.
- Correct server-owner configuration restrictions and member rank/board/claim access.
- Existing public leaderboard metrics, opt-in aliases, and live statistics API remain compatible; R16 independent XP rankings are Discord-only.

## Install via GitHub Pages
1. Extract this ZIP.
2. Open the **website** repo (Ricoaye/bizzy-website), not the Railway bot repo.
3. Upload the extracted files into the same publishing folder as the current index.html (normally main / root). Preserve the assets folder. Replace only files in this ZIP, or merge any personal changes into the new versions.
4. Commit together to main and wait for the GitHub Pages deployment. Refresh https://bizzybot.app/ after it completes.
5. Open Commands → Setup guides, and search for levels or voicelogs. Copy commands with your server's chosen prefix.
6. Deploy the separate R16 bot update if you haven't already. Website documentation does not install commands on the bot.

Do not change, delete or overwrite the existing CNAME, .nojekyll, assets/logo.webp, assets/site-config.js, assets/public-config.js, or CSS files. They are intentionally omitted from this archive. Your custom domain, logo, optional links, public API base URL, theme and animations remain as configured in the existing website. The website does not need a new API URL for R16. Never add secrets, bot tokens or PostgreSQL credentials to GitHub Pages.

## Verification
Compared against the saved R15 website and R16 bot command source. All 21 new routes match the R16 definitions, all previous 584 catalogue records are unchanged, and the command metadata counts are consistent. Verified HTML and local navigation links, JavaScript syntax and executed the catalogue/guide data in Node; confirmed unchanged CSS, branding, public configuration and four public metrics. The local Chromium executable was unavailable, so a live visual/browser smoke test was not performed. Neither GitHub Pages nor Railway has been deployed by this package build.
