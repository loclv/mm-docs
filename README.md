# Starlight Starter Kit: Docs for `mm`

`mm` CLI - <https://github.com/loclv/mm>.

## Project Structure

Inside of your Astro + Starlight project, you'll see the following folders and files:

```text
├─docs/
│   └─scripts.md
├─public/
├─src/
│   ├─assets/
│   ├─content/
│   │   └─docs/
│   │       ├─guides/
│   │       ├─reference/
│   │       └─index.md
│   ├─integrations/
│   │   └─beautiful-mermaid.mjs
│   └─content.config.ts
├─astro.config.mjs
├─package.json
└─tsconfig.json
```

Starlight looks for `.md` files in the `src/content/docs/` directory. Each file is
exposed as a route based on its file name.

Images can be added to `src/assets/` and embedded in Markdown with a relative link.

Static assets, like favicons, can be placed in the `public/` directory.

## Diagrams

Mermaid code fences are rendered to inline SVG at build time by
[`beautiful-mermaid`](https://github.com/lukilabs/beautiful-mermaid), through
`src/integrations/beautiful-mermaid.mjs`. Write them like any other code block,
in Markdown:

````md
```mermaid
flowchart TD
  A --> B
```
````

- No client-side runtime. The fence is replaced with an SVG during
  `bun build`, so pages ship no Mermaid JavaScript.
- Theme-aware. Colors are Starlight CSS custom properties, so a diagram
  follows the light/dark theme without being re-rendered.
- Supported types. Flowchart, state, sequence, class, ER, and XY charts are
  detected from the diagram source.
- Fails loudly. A diagram `beautiful-mermaid` cannot render stops the build
  with an error naming the file.
- Readable by default. The SVG is displayed at 1.25× its natural size, so
  the library's 13px labels render at about 16px. Wide diagrams scroll
  horizontally instead of shrinking.

To change the default colors, spacing, or scale, pass options to the
integration in `astro.config.mjs`:

```js
beautifulMermaid({ font: 'Inter', padding: 24, scale: 1.4 })
```

## Commands

All commands are run from the root of the project, from a terminal:

| Command | Action |
|---|---|
| `bun install` | Installs dependencies |
| `bun run dev` | Starts local dev server at `localhost:4321` |
| `bun run build` | Build your production site to `./dist/` |

Use `bun run dev` or `node_modules/.bin/astro dev`, so the project uses its own
Astro version. A global `astro` command can be an older version and fail to
render the docs.

## Want to learn more?

Check out [Starlight’s docs](https://starlight.astro.build/), read [the Astro documentation](https://docs.astro.build), or jump into the [Astro Discord server](https://astro.build/chat).
