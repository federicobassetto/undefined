// @ts-check
import { defineConfig } from 'astro/config';

const isCi = process.env.CI === 'true' || process.env.GITHUB_ACTIONS === 'true';

// https://astro.build/config
export default defineConfig({
  site: 'https://YOUR_GITHUB_USERNAME.github.io',
  // Project Pages: /undefined — set to '/' for a user/org site (username.github.io)
  base: isCi ? '/undefined' : '/',
  output: 'static',
});
