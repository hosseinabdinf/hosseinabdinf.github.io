import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { base, origin, demo } from './scripts/site-config.mjs';
import { protectMarkdown, validateMath } from './scripts/markdown.ts';

export default defineConfig({
  site: origin,
  base,
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  outDir: process.env.SITE_OUT_DIR || './dist',
  cacheDir: `./node_modules/.astro-${demo ? 'demo' : 'production'}`,
  integrations: demo ? [] : [sitemap({ filter: (url) => !/\/404(?:\/|\.html)$/.test(new URL(url).pathname) })],
  markdown: {
    processor: unified({
      smartypants: false,
      remarkPlugins: [remarkMath, [protectMarkdown, { base }]],
      rehypePlugins: [[rehypeKatex, { trust: false, strict: 'error' }], validateMath],
    }),
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
});
