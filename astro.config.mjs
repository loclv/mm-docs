// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';

// https://astro.build/config
export default defineConfig({
	integrations: [
		// Must come before Starlight so the mermaid code blocks are transformed.
		mermaid({ autoTheme: true }),
		starlight({
			title: 'mm',
			logo: { src: './src/assets/logo.svg', alt: 'mm logo' },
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
