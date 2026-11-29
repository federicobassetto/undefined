## Working with me

- Ask clarifying questions directly in the chat as plain text (a numbered list is fine). Do not use the multiple-choice question tool / Q&A popup.

## Site conventions

- The writing section is called **"Blog"** (never "Essays"). Posts live in `src/content/blog/<locale>/`.
- The diagram page is the **"Idea map"** (`/idea-map/`). Links to it read **"Open in idea map →"**.
- Site name: **Undefined**. Design: "Modern essay" (Newsreader + Inter); tokens in `src/styles/global.css`.
- Admin (`/admin`) is gated by GitHub sign-in (worker in `oauth/`) and only edits the idea map; Blog posts are edited in Pages CMS (`.pages.yml`).
- The old radar/books "Library" is hidden in `src/modules/library/` — don't delete it.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
