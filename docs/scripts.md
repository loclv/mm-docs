# Scripts

## Made the OG image with `gen-og`

`gen-og` - <https://github.com/loclv/gen-og-img>

Made docs/public/og.png (1200 × 630): title “mm”, the tagline from the home page, your logo, and <github.com/loclv/mm>. The dark background and orange accent match the logo.
Set og:image, twitter:image, and twitter:card meta tags in astro.config.mjs, so every page uses the same preview image.

```bash
gen-og --title "mm" --subtitle "Generate a Conventional Commit message from Git changes and commit it in one step." --domain "github.com/loclv/mm" --template editorial --logo ./src/assets/logo.svg --logo-width 180 --accent "#ff7a59" --background "#0e1116" --output public/og.png
```
