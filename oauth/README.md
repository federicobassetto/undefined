# Decap OAuth proxy (Cloudflare Worker)

GitHub’s OAuth **client secret cannot live in this static GitHub Pages site** — anyone could read it. The proxy code can live in the repo; the secret must stay in Cloudflare (free tier is enough).

Only GitHub user `federicobassetto` should be able to finish login (`ALLOWED_LOGIN`). Repo **write** access is a second gate: even if someone bypassed the allowlist, GitHub would reject their commits without write permission.

## One-time setup

1. Create a [GitHub OAuth App](https://github.com/settings/developers):
   - **Homepage URL:** `https://federicobassetto.github.io/undefined/`
   - **Authorization callback URL:** `https://YOUR_WORKER.YOUR_SUBDOMAIN.workers.dev/callback`
2. Install Wrangler and log in:
   ```bash
   cd oauth
   npx wrangler login
   npx wrangler secret put GITHUB_CLIENT_ID
   npx wrangler secret put GITHUB_CLIENT_SECRET
   npx wrangler secret put ALLOWED_LOGIN
   # value: federicobassetto
   npx wrangler deploy
   ```
3. In `public/admin/config.yml`, set:
   ```yaml
   base_url: https://YOUR_WORKER.YOUR_SUBDOMAIN.workers.dev
   ```
4. Commit and push — Pages rebuilds, then open `/admin/` and login with GitHub.

## Local editing (no OAuth)

```bash
npm run dev
# other terminal:
npx decap-server
```

Open `http://localhost:4321/admin/` — uses `local_backend` and writes files on disk.
