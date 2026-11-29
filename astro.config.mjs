// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { unified } from '@astrojs/markdown-remark';

/**
 * Hosting: GitHub Pages project site → https://federicobassetto.github.io/undefined/
 * To move to a root domain later (Cloudflare Pages, custom domain), set
 * SITE_URL and BASE_PATH=/ in that host's build settings — nothing else changes.
 */
const site = process.env.SITE_URL ?? 'https://federicobassetto.github.io';
const base = process.env.BASE_PATH ?? '/undefined';

/** Pages CMS saves images as `/uploads/x.png`; prefix them with the base path. */
function rehypeBaseUrls() {
  const prefix = base.replace(/\/$/, '');
  /** @param {any} node */
  const walk = (node) => {
    if (node.type === 'element') {
      for (const attr of ['src', 'href']) {
        const v = node.properties?.[attr];
        if (typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') && prefix && !v.startsWith(prefix + '/')) {
          node.properties[attr] = prefix + v;
        }
      }
    }
    node.children?.forEach(walk);
  };
  return /** @param {any} tree */ (tree) => walk(tree);
}

// https://astro.build/config
export default defineConfig({
  site,
  base,
  output: 'static',
  integrations: [react()],
  markdown: { processor: unified({ rehypePlugins: [rehypeBaseUrls] }) },
  i18n: {
    // Multi-language later: add 'it' here and a src/content/blog/it/ folder.
    defaultLocale: 'en',
    locales: ['en'],
    routing: { prefixDefaultLocale: false },
  },
});
