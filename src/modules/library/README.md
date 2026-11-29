# Library module (hidden)

The old "Ideas Radar" and book/idea list. Kept intact but **not routed**, so
nothing here appears on the site.

- Content: `src/content/library/*.md` (collection `library`, schema in `content.ts`)
- Pages: `pages/` (radar, list, entry detail) — Astro only routes `src/pages/`,
  so these are dormant.
- Components, helpers and the old theme: `components/`, `lib/`, `styles/`,
  `LibraryLayout.astro`.

## Bring it back

1. Copy `pages/*` into `src/pages/library/` and fix the relative imports
   (e.g. `../../LibraryLayout.astro` → `../../../modules/library/LibraryLayout.astro`).
2. Update links inside them from `${base}radar/…`, `${base}list/`,
   `${base}entries/…` to `${base}library/…`.
3. Ideally swap `LibraryLayout` for the main `BaseLayout` so it matches the site design.
4. Add a "Library" link in `src/layouts/BaseLayout.astro`.
