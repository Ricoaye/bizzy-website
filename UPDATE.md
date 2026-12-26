# Bizzy — Black & White / Obsidian website update

This is an **assets-only update** to the static Bizzy R13 website. It uses the exact photo you supplied as `assets/logo.webp`. The website displays the photo in grayscale without modifying the original image.

## Install

1. Back up your website repository.
2. Extract the ZIP.
3. In your website repository (Ricoaye/bizzy-website), open **Code → Add file → Upload files**.
4. Drag the extracted **assets** folder into the upload area at the repository root, so it merges with the current assets folder. Existing files in the patch are updated; unrelated files remain in place.
5. Commit the changes. Wait for GitHub Pages to deploy. Refresh https://bizzybot.app (Ctrl+F5 if the old CSS is cached).

This package intentionally does not include or modify `index.html`, `commands.html`, `CNAME`, `site-config.js`, `catalog.js`, `guides.js`, bot code, or Railway settings. Your custom domain, public links, command counts, and existing HTML text edits remain intact.

## Updated files

- `assets/home.css`: neutral black-and-white homepage and hero photo treatment.
- `assets/styles.css`: neutral black-and-white command directory.
- `assets/home.js`: logo integration for header, footer, Studio preview, hero artwork and favicon.
- `assets/app.js`: logo integration for command sidebar, small brand mark and favicon.
- `assets/logo.webp`: your supplied original photo (verbatim).

If you manually customized any of these four CSS/JS files after downloading the previous ZIP, back them up and merge any changes you want to retain. This patch is built from the shared R13 website source and is not a direct edit of the live repository.

To change the image again, replace `assets/logo.webp` with another WebP image using that filename.

## Verification

Local checks are run against the shared R13 site and the supplied photo. No external deployment is performed.
