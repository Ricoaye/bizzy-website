# Website verification

- The command metadata is preserved from the user's R13 release: 525 routes, 317 documented root commands and 21 categories.
- Verified each local page, linked asset, category link, and command deep link. JavaScript syntax checks passed.
- Chromium browser checks passed at desktop (1440 x 1000) and mobile (390 x 844) viewports: no horizontal overflow, preview tab navigation and keyboard support, search autocomplete, clipboard copy, submitted search, command details, setup guides, changelog, legacy deep link redirects, FAQ, and mobile navigation.
- Tested optional public links with a fixture: valid HTTPS URLs appear; script URLs and credential-bearing URLs are rejected. No browser script errors were observed.
- Inspected desktop and mobile landing page renders and fixed a decorative overlay and overflow.
- Tested at a local project subpath as a static website. No external URLs are configured; GitHub Pages publication, Discord installation, and live status are not performed or verified.
