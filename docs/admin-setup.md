# Browser admin (Decap) — set up later

Today, edit content by changing Markdown files in `src/content/entries/` and committing.

When you want to edit from the website instead:

1. Keep the scaffolding already in the repo:
   - UI: `/admin/` (`src/pages/admin/index.astro`)
   - Config: `public/admin/config.yml`
   - OAuth worker: `oauth/` (Cloudflare Worker — free)
2. Create a **private** GitHub repo `federicobassetto/undefined` (write access = only you).
3. Create a GitHub OAuth App and deploy the worker — follow [`oauth/README.md`](../oauth/README.md).
4. Set `ALLOWED_LOGIN=federicobassetto` on the worker.
5. Put the worker URL in `public/admin/config.yml` as `base_url`.
6. Push → GitHub Pages rebuilds → open `/admin/` → Login with GitHub → Publish commits to `master`.

**Do not** put the OAuth client secret in the static site. The Worker holds secrets; Pages stays public HTML.

### Local Decap (optional)

```bash
npm run dev
npx decap-server
```

Open `http://localhost:4321/admin/` — writes files on disk via `local_backend`.
