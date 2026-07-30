# undefined

Astro + TypeScript blog on GitHub Pages, with Decap CMS admin and a homepage **graph** of linked posts.

## Features

- **Graph view** (home): posts as nodes, `related` slugs as edges
- **List view** (home toggle + `/blog/`): standard blog reading list
- **Admin** (`/admin/`): Decap CMS → commits Markdown into `src/content/posts`
- **No Ruby** — Node/TypeScript only

## Local development

```bash
cd ~/repos/undefined
npm install
npm run dev
```

Blog: http://localhost:4321  
Admin (local backend): in another terminal run `npx decap-server`, then open http://localhost:4321/admin/

## Connecting posts

In frontmatter:

```yaml
related:
  - other-post-slug
```

Those links draw edges on the graph and show under “Connected posts” on each article.

## Deploy to GitHub Pages

1. Create repo `undefined`, push `main`.
2. **Settings → Pages → Source: GitHub Actions**.
3. In `public/admin/config.yml` set `repo: YOUR_GITHUB_USERNAME/undefined`.
4. In `astro.config.mjs` set `site` to your Pages URL host.
5. Production admin login needs a GitHub OAuth app + OAuth proxy (`backend.base_url`). Keep the client secret off the static site. Repo **write** access is what blocks strangers from publishing.

For a user site (`username.github.io`) instead of a project site, set `base: '/'` in `astro.config.mjs` (including in CI).
