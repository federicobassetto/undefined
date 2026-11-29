# Undefined

*Notes on questions I haven't settled yet.*

Personal Blog + Idea map. Astro static site on GitHub Pages:
<https://federicobassetto.github.io/undefined/>

## Where things are

| What | Where | How to edit |
|---|---|---|
| Blog posts | `src/content/blog/en/*.md` | [Pages CMS](https://app.pagescms.org) (rich editor, images) or by hand |
| Images | `public/uploads/` | Uploaded via Pages CMS |
| Idea map | `src/content/map/ideas.json` | `/admin` (sign in with GitHub) |
| Site title, repo, login URL | `src/site.config.ts` | by hand |
| Design tokens | `src/styles/global.css` | by hand |
| Hidden Library (old radar) | `src/modules/library/` | see its README |

Every save in Pages CMS or `/admin` is a commit on `master`; GitHub Actions
rebuilds the site in about a minute.

- **Blog ↔ Idea map:** in `/admin`, select an idea and tick the posts about it.
  The post then shows a map preview with "Open in idea map →", and the idea's
  panel on the map lists the post.
- **Drafts:** `draft: true` posts are visible only in `npm run dev`.
- **Languages:** posts live in `src/content/blog/<locale>/`. Adding Italian
  later = add `'it'` to `i18n.locales` in `astro.config.mjs` + an `it/` folder.

## Setup

- Pages CMS: sign in at <https://app.pagescms.org> with GitHub, install its
  app on this repo, open it. Config is `.pages.yml`.
- `/admin` sign-in: one-time setup in [`oauth/README.md`](oauth/README.md).

## Develop

```bash
npm install
npm run dev     # http://localhost:4321/undefined/
npm run build
```

## Moving off GitHub Pages later

Build with `SITE_URL=https://your.domain BASE_PATH=/` (e.g. in Cloudflare
Pages settings) and add the new origin to `ALLOWED_ORIGINS` in
`oauth/wrangler.toml`.
