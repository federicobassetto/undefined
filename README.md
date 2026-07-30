# undefined

Personal **Ideas Radar** (ThoughtWorks-style rings) — one radar per category. Content is plain Markdown with shared frontmatter so you can add list/chart views later without changing the data model.

## Rings (your mapping)

| Mark | Ring   | Meaning                                      |
|------|--------|----------------------------------------------|
| `+`  | adopt  | Ideas you stand behind                       |
| `-`  | assess | Not fully convinced — still weighing         |
| `x`  | hold   | Do not endorse                               |

(`trial` can be added back later.)

## Content model

All entries live in [`src/content/entries/`](src/content/entries/). Example frontmatter:

```yaml
---
title: tax wealth not work
pubDate: 2026-07-30
status: published
kind: idea
category: politics
ring: adopt
related: []
---

Write your notes here.
```

- **Required for radar:** `status: published` + `category` + `ring`
- **Optional:** `kind`, `attribution`, `related`
- Drafts are hidden from radar and list (entry URLs still work for local preview)
- Omit `ring` to keep an entry off the radar (useful later for books/posts)

## Views

- `/` — Politics Ideas Radar (starter)
- `/radar/[category]/` — radar for any category
- `/entries/[slug]/` — note page

Theme tokens: [`src/styles/tokens.css`](src/styles/tokens.css).

## Local development

```bash
npm install
npm run dev
```

Edit Markdown in the repo. Commit when you want a deploy (GitHub Pages on push to `master`).

## Browser editing later

Decap scaffolding is in place but not required yet. See [`docs/admin-setup.md`](docs/admin-setup.md).
