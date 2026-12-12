---
name: beautiful-mermaid
description: >-
  Draw Mermaid diagrams as beautiful SVGs or terminal ASCII with
  beautiful-mermaid (lukilabs/beautiful-mermaid). Use when you need to render a
  flowchart, state, sequence, class, ER, or XY chart to SVG or ASCII, theme
  diagrams, or add rendered diagram assets to the docs site.
---

# Drawing Mermaid Diagrams with beautiful-mermaid

[`beautiful-mermaid`](https://github.com/lukilabs/beautiful-mermaid) renders
Mermaid source to SVG or ASCII/Unicode synchronously — no DOM, no async, no
browser required. It supports six diagram types and 15 built-in themes.

## Install

```bash
bun add beautiful-mermaid   # or: npm install beautiful-mermaid
```

## Render to SVG

```ts
import { renderMermaidSVG } from 'beautiful-mermaid'

const svg: string = renderMermaidSVG(`
  graph TD
    A[Start] --> B{Decision}
    B -->|Yes| C[Action]
    B -->|No| D[End]
`)
```

Rendering is fully synchronous. For an async context use
`renderMermaidSVGAsync(text, options?)`.

Write the result to a file for a static asset:

```ts
import { writeFileSync } from 'node:fs'
import { renderMermaidSVG, THEMES } from 'beautiful-mermaid'

const svg = renderMermaidSVG(`graph LR; A --> B --> C`, THEMES['tokyo-night'])
writeFileSync('src/assets/diagram.svg', svg)
```

## Render to ASCII / terminal

```ts
import { renderMermaidASCII } from 'beautiful-mermaid'

// Unicode box drawing (default)
console.log(renderMermaidASCII(`graph LR; A --> B`))

// Pure ASCII for maximum compatibility
renderMermaidASCII(`graph LR; A --> B`, { useAscii: true })
```

ASCII options: `useAscii`, `paddingX`, `paddingY`, `boxBorderPadding`,
`colorMode` (`'none' | 'auto' | 'ansi16' | 'ansi256' | 'truecolor' | 'html'`),
`theme`.

## Supported diagram types

The renderer auto-detects the type from the source's first word.

| Type | Opening |
|------|---------|
| Flowchart | `graph TD` (also `LR`, `BT`, `RL`) |
| State | `stateDiagram-v2` |
| Sequence | `sequenceDiagram` |
| Class | `classDiagram` |
| ER | `erDiagram` |
| XY chart | `xychart-beta` (bar, line, combined, `horizontal`) |

XY charts use `title`, `x-axis`, `y-axis`, `bar`, and `line` declarations and
are auto-detected — no separate function.

## Theming

Every theme derives from two colors, `bg` and `fg` (Mono Mode). Provide
optional enrichment colors to override parts:

```ts
renderMermaidSVG(diagram, {
  bg: '#1a1b26',
  fg: '#a9b1d6',
  line: '#3d59a1',
  accent: '#7aa2f7',
  muted: '#565f89',
  surface: '#292e42',
  border: '#3d59a1',
})
```

Built-in themes are available from `THEMES`: `zinc-light`, `zinc-dark`,
`tokyo-night`, `tokyo-night-storm`, `tokyo-night-light`, `catppuccin-mocha`,
`catppuccin-latte`, `nord`, `nord-light`, `dracula`, `github-light`,
`github-dark`, `solarized-light`, `solarized-dark`, `one-dark`.

Use any VS Code theme via Shiki:

```ts
import { getSingletonHighlighter } from 'shiki'
import { renderMermaidSVG, fromShikiTheme } from 'beautiful-mermaid'

const highlighter = await getSingletonHighlighter({ themes: ['vitesse-dark'] })
const colors = fromShikiTheme(highlighter.getTheme('vitesse-dark'))
renderMermaidSVG(diagram, colors)
```

Because colors are CSS custom properties on the `<svg>`, passing
`bg: 'var(--background)'` and `fg: 'var(--foreground)'` lets themes switch live
without re-rendering (combine with `transparent: true`).

## RenderOptions

| Option | Type | Default | Purpose |
|--------|------|---------|---------|
| `bg` / `fg` | `string` | `#FFFFFF` / `#27272A` | Base colors (hex or CSS var) |
| `line` | `string?` | derived | Edge/connector color |
| `accent` | `string?` | derived | Arrow heads, highlights, chart series |
| `muted` | `string?` | derived | Secondary text and labels |
| `surface` | `string?` | derived | Node fill tint |
| `border` | `string?` | derived | Node stroke |
| `font` | `string` | `Inter` | Font family (bare name) |
| `transparent` | `boolean` | `false` | Transparent background |
| `padding` | `number` | `40` | Canvas padding (px) |
| `nodeSpacing` | `number` | `24` | Space between sibling nodes |
| `layerSpacing` | `number` | `40` | Space between layers |
| `componentSpacing` | `number` | `24` | Space between disconnected components |
| `thoroughness` | `number` | `3` | Crossing-minimization trials, 1–7 |
| `interactive` | `boolean` | `false` | Hover tooltips on XY charts |

Edge styling inside the diagram (flowcharts and state diagrams):

```
graph TD
  A --> B --> C
  linkStyle 0 stroke:#ff0000,stroke-width:2px
  linkStyle default stroke:#888888
```

## In this docs project

Markdown pages under `src/content/docs/` render fenced code blocks with the
`mermaid` language through the `astro-mermaid` integration — just write:

````md
```mermaid
graph TD
  A --> B
```
````

MDX pages are not transformed by `astro-mermaid`; use the element its client
script renders instead (see `src/content/docs/index.mdx`):

```mdx
<pre className="mermaid">{`flowchart TD
  A --> B`}</pre>
```

Use `beautiful-mermaid` when you need a **static asset** (an `.svg` file in
`src/assets/`, an ASCII diagram in a terminal/README, or a themed render the
integration cannot produce) rather than an inline code block.

## Key API

- `renderMermaidSVG(text, options?) => string` — synchronous SVG
- `renderMermaidSVGAsync(text, options?) => Promise<string>` — async SVG
- `renderMermaidASCII(text, options?) => string` — ASCII/Unicode
- `parseMermaid(text)` — structured graph object
- `fromShikiTheme(theme)` — diagram colors from a Shiki theme
- `THEMES` — all built-in themes
- `DEFAULTS` — default `{ bg, fg }`
