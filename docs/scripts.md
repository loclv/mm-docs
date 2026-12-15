# Scripts

## Made the OG image with `gen-og`

`gen-og` - <https://github.com/loclv/gen-og-img>

Made docs/public/og.png (1200 × 630): title “mm”, the tagline from the home page, your logo, and <github.com/loclv/mm>. The dark background and orange accent match the logo.
Set og:image, twitter:image, and twitter:card meta tags in astro.config.mjs, so every page uses the same preview image.

```bash
gen-og --title "mm" --subtitle "Generate a Conventional Commit message from Git changes and commit it in one step." --domain "github.com/loclv/mm" --template editorial --logo ./src/assets/logo.svg --logo-width 180 --accent "#ff7a59" --background "#0e1116" --output public/og.png
```

## Start the dev server

The project uses Astro 7.5.1 from `node_modules`. Start the dev server with the
local Astro binary, not the global `astro` command:

```bash
node_modules/.bin/astro dev --background
```

Manage it with `node_modules/.bin/astro dev status`, `dev stop`, and `dev logs`.
A global Astro 7.4.4 does not load the Markdown processor and returns 404 or
500 errors for the docs pages.
