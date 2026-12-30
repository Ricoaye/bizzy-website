# Bizzy V9 Freemium R17 website patch

1. Merge these files into the existing website repository root (R16 website required). Do not delete the existing assets, branding or GitHub Pages CNAME. Commit/push and wait for Pages to deploy.
2. Open https://bizzybot.app/premium.html to see the pricing page. The homepage and command directory update to V9 R17 and 611 documented command routes.
3. The site's existing `assets/site-config.js` and `assets/public-config.js` are deliberately not included: preserve your real bot invite, dashboard, support URLs, and public API URL. Set the official Discord installation link in your existing `site-config.js` if you wish to offer an invite. Public Free enrollment must be enabled on Railway, or installations still require owner authorization.
4. Until the Discord Developer Portal guild subscription is configured and live, leave `assets/premium-config.js` checkoutUrl blank. The page labels $4.99 as a planned price, not a live offer. When your official Discord app store checkout is ready, set `checkoutUrl` to its genuine HTTPS discord.com URL and `displayPrice` to the actual monthly USD price in that config file. Never paste tokens, license keys or Stripe/payment secrets into GitHub Pages.
5. The static page does not collect payments, authenticate owners or unlock entitlements. The bot verifies the paid guild subscription through Discord; the existing authenticated dashboard displays server plan status. Use `,premium plans` and `,premium status` in Discord.

The patch uses your existing black-and-white theme and logo, and leaves the public leaderboard and statistics API connections intact.
