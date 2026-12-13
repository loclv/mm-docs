import { renderMermaidSVG } from 'beautiful-mermaid';
import { isSatteriProcessor, satteri } from '@astrojs/markdown-satteri';

/**
 * Colors come from Starlight's CSS custom properties, so a diagram follows the
 * light/dark theme without being re-rendered. `transparent` keeps the page
 * background behind the SVG.
 */
const DEFAULT_OPTIONS = {
	bg: 'var(--sl-color-bg)',
	fg: 'var(--sl-color-text)',
	line: 'var(--sl-color-gray-5)',
	accent: 'var(--sl-color-accent)',
	muted: 'var(--sl-color-gray-3)',
	surface: 'var(--sl-color-bg-sidebar)',
	border: 'var(--sl-color-gray-5)',
	transparent: true,
};

// `text-align` rather than flex centering: a flex item wider than the container
// would have its left edge clipped and unreachable by overflow scrolling.
const WRAPPER_STYLE = 'text-align:center;margin:2rem 0;overflow-x:auto;';

/**
 * `beautiful-mermaid` uses fixed 13px node labels. Enlarging the SVG's
 * displayed width and height keeps the layout intact while making the text
 * comfortably readable; the viewBox is untouched.
 */
const DEFAULT_SCALE = 1.25;

function scaleSvg(svg, scale) {
	if (scale === 1) return svg;

	return svg.replace(/<svg\b[^>]*>/, (tag) =>
		tag.replace(
			/\swidth="([\d.]+)"\s+height="([\d.]+)"/,
			(_, width, height) =>
				` width="${Number(width) * scale}" height="${Number(height) * scale}"`,
		),
	);
}

/** Render every ```mermaid fence to inline SVG. */
function mermaidPlugin(options) {
	return {
		name: 'beautiful-mermaid',
		element: {
			filter: ['pre'],
			visit(node, context) {
				const code = node.children?.find(
					(child) => child.type === 'element' && child.tagName === 'code',
				);

				const className = code?.properties?.className;
				if (!Array.isArray(className) || !className.includes('language-mermaid')) {
					return;
				}

				const source = context.textContent(code);

				let svg;
				try {
					svg = renderMermaidSVG(source, options);
				} catch (error) {
					context.report({
						message: `beautiful-mermaid could not render this diagram: ${error.message}`,
						node,
						severity: 'error',
					});
					return;
				}

				// The library embeds Google Fonts imports; drop them so the page makes
				// no third-party request and falls back to the system font stack.
				const markup = scaleSvg(
					svg.replace(/@import url\([^)]*\);?/g, '').trim(),
					options.scale,
				);

				// A raw HAST node is emitted after MDX parsing, so neither smart
				// punctuation nor the MDX expression parser can corrupt the SVG.
				context.replaceNode(node, {
					type: 'raw',
					value: `<div class="beautiful-mermaid" style="${WRAPPER_STYLE}">${markup}</div>`,
				});
			},
		},
	};
}

/** Keep `mermaid` code fences out of Shiki so the HAST plugin can see them. */
function withMermaidExcluded(syntaxHighlight) {
	if (syntaxHighlight === false) return syntaxHighlight;

	if (typeof syntaxHighlight === 'string') {
		return { type: syntaxHighlight, excludeLangs: ['mermaid'] };
	}

	const current = syntaxHighlight ?? { type: 'shiki' };
	const excludeLangs = current.excludeLangs ?? [];
	return {
		...current,
		excludeLangs: excludeLangs.includes('mermaid')
			? excludeLangs
			: [...excludeLangs, 'mermaid'],
	};
}

/**
 * Astro integration that swaps the client-side Mermaid runtime for build-time
 * rendering with beautiful-mermaid.
 */
export default function beautifulMermaid({
	scale = DEFAULT_SCALE,
	...renderOptions
} = {}) {
	const options = { ...DEFAULT_OPTIONS, scale, ...renderOptions };

	return {
		name: 'beautiful-mermaid',
		hooks: {
			'astro:config:setup': ({ config, updateConfig, logger }) => {
				const processor = config.markdown?.processor;

				if (!processor || !isSatteriProcessor(processor)) {
					throw new Error(
						'beautiful-mermaid requires Astro 7 with the Sätteri markdown processor.',
					);
				}

				const existing = processor.options ?? {};
				updateConfig({
					markdown: {
						// Highlighting runs before user HAST plugins, so leave mermaid
						// fences untouched until this integration renders them.
						syntaxHighlight: withMermaidExcluded(
							config.markdown?.syntaxHighlight,
						),
						processor: satteri({
							...existing,
							hastPlugins: [
								...(existing.hastPlugins ?? []),
								mermaidPlugin(options),
							],
						}),
					},
				});

				logger.info('Rendering Mermaid diagrams with beautiful-mermaid at build time.');
			},
		},
	};
}
