/** Site-wide settings. */
export const SITE = {
  title: 'Undefined',
  subtitle: "Notes on questions I haven't settled yet.",
  author: 'Federico Bassetto',
  locale: 'en',
};

/** Where the admin reads and writes the idea map. */
export const REPO = {
  owner: 'federicobassetto',
  name: 'undefined',
  branch: 'master',
  mapPath: 'src/content/map/ideas.json',
};

/** Only this GitHub account can open /admin. */
export const ADMIN_LOGIN = 'federicobassetto';

/**
 * URL of the GitHub login worker (oauth/). Set after `npx wrangler deploy`,
 * e.g. 'https://undefined-auth.<your-subdomain>.workers.dev'.
 */
export const AUTH_URL = 'https://undefined-auth.undefined-auth.workers.dev';

export const PAGES_CMS_URL = 'https://app.pagescms.org';
