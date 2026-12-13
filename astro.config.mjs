// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import beautifulMermaid from './src/integrations/beautiful-mermaid.mjs';

// https://astro.build/config
export default defineConfig({
	// Needed so Starlight emits absolute og:image / twitter:image URLs.
	site: 'https://michaelcurrin.github.io/auto-commit-msg/',
	integrations: [
		// Must come before Starlight so the mermaid code blocks are transformed.
		beautifulMermaid(),
		starlight({
			title: 'mm',
			logo: { src: './src/assets/logo.svg', alt: 'mm logo' },
			// Same preview image on every page; made with gen-og (see public/og.png).
			head: [
				{
					tag: 'meta',
					attrs: { property: 'og:image', content: 'https://michaelcurrin.github.io/auto-commit-msg/og.png' },
				},
				{
					tag: 'meta',
					attrs: { name: 'twitter:image', content: 'https://michaelcurrin.github.io/auto-commit-msg/og.png' },
				},
				{
					tag: 'meta',
					attrs: { name: 'twitter:card', content: 'summary_large_image' },
				},
			],
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/MichaelCurrin/auto-commit-msg' }],
			sidebar: [
				{
					label: 'Getting started',
					items: [
						{ label: 'Overview', link: '/' },
						{ label: 'Installation', slug: 'guides/installation' },
						{ label: 'Usage', slug: 'guides/usage' },
					],
				},
				{
					label: 'Guides',
					items: [
						{ label: 'Configuration', slug: 'guides/configuration' },
						{ label: 'Chat modes', slug: 'guides/chat-modes' },
						{ label: 'commitlint', slug: 'guides/commitlint' },
					],
				},
				{
					label: 'Reference',
					items: [
						{ label: 'CLI reference', slug: 'reference/cli' },
						{ label: 'Architecture', slug: 'reference/architecture' },
					],
				},
			],
		}),
	],
});
