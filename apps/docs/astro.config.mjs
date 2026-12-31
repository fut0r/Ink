import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  output: 'static',
  site: 'https://ink.arabdev.site',
  base: '/docs',
  integrations: [
    starlight({
      title: 'Ink.',
      description: 'Documentation for Ink — a quiet, local-first Markdown editor.',
      logo: {
        light: './src/assets/ink-icon-dark.svg',
        dark: './src/assets/ink-icon-light.svg',
        alt: 'Ink logo',
      },
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/fut0r/Ink',
        },
      ],
      customCss: ['./src/styles/custom.css'],
      sidebar: [
        {
          label: 'Start Here',
          items: [
            { label: 'Introduction', slug: 'index' },
            { label: 'Installation', slug: 'installation' },
            { label: 'Getting Started', slug: 'getting-started' },
            { label: 'Interface Overview', slug: 'interface-overview' },
          ],
        },
        {
          label: 'Writing',
          items: [
            { label: 'Creating Documents', slug: 'creating-documents' },
            { label: 'Editing Markdown', slug: 'editing-markdown' },
            { label: 'Live Preview', slug: 'live-preview' },
            { label: 'Images and Media', slug: 'images-and-media' },
            { label: 'Keyboard Shortcuts', slug: 'keyboard-shortcuts' },
            { label: 'Import and Export', slug: 'import-and-export' },
          ],
        },
        {
          label: 'Customization',
          items: [
            { label: 'Themes', slug: 'themes' },
            { label: 'Typography Customization', slug: 'typography-customization' },
            { label: 'Page Customization', slug: 'page-customization' },
          ],
        },
        {
          label: 'Platforms & Privacy',
          items: [
            { label: 'Desktop vs Web', slug: 'desktop-vs-web' },
            { label: 'Privacy and Local Storage', slug: 'privacy' },
            { label: 'Troubleshooting', slug: 'troubleshooting' },
            { label: 'FAQ', slug: 'faq' },
          ],
        },
        {
          label: 'Project',
          items: [
            { label: 'Contributing', slug: 'contributing' },
            { label: 'Building from Source', slug: 'building-from-source' },
          ],
        },
      ],
    }),
  ],
});
