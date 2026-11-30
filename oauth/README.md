# GitHub sign-in for /admin (Cloudflare Worker)

`/admin` only opens after you sign in with GitHub as `federicobassetto`.
This small worker does the sign-in, because it needs a secret that can't
live in the public site. Free Cloudflare plan is enough.

## Security, in short

- The site is public static HTML with **no secrets**. Anyone can load `/admin`,
  but they only see a "Sign in with GitHub" button.
- The worker gives a token **only** to `ALLOWED_LOGIN` and only sends it to the
  origins in `ALLOWED_ORIGINS`.
- The token comes from a **GitHub App** installed only on the `undefined` repo,
  with only "Contents: read & write". It can't touch your other repos and it
  expires after 8 hours. It's kept in the browser tab (sessionStorage) and is
  gone when you close the tab.
- Even with a token, GitHub rejects writes from anyone without write access
  to the repo.

## One-time setup (~10 minutes)

1. **Create a GitHub App** at <https://github.com/settings/apps/new>
   - Name: anything unique across all of GitHub, e.g. `federicobassetto-undefined-admin`.
     The name is only a label (the code never uses it); `undefined-admin` is already taken.
   - Homepage URL: `https://federicobassetto.github.io/undefined/`
   - Callback URL: `https://undefined-auth.<your-subdomain>.workers.dev/callback`
     (you'll know `<your-subdomain>` after step 3; you can edit this later)
   - Tick **Expire user authorization tokens**
   - Untick **Webhook → Active**
   - Repository permissions → **Contents: Read and write** (Metadata: read is automatic)
   - Where can it be installed: **Only on this account**
   - Create, then **Generate a new client secret**. Note the **Client ID** and the secret.
   - Left menu → **Install App** → your account → **Only select repositories** → `undefined`.

2. **Deploy the worker**
   ```bash
   cd oauth
   npx wrangler login
   npx wrangler secret put GITHUB_CLIENT_ID
   npx wrangler secret put GITHUB_CLIENT_SECRET
   npx wrangler deploy
   ```
   The deploy prints the URL, e.g. `https://undefined-auth.<your-subdomain>.workers.dev`.

3. **Connect them**
   - Put that URL + `/callback` as the GitHub App's Callback URL.
   - Put that URL (no trailing slash) in `AUTH_URL` in `src/site.config.ts`, commit and push.

4. Open <https://federicobassetto.github.io/undefined/admin/> → **Sign in with GitHub**.

## Moving the site to another domain later

Add the new origin to `ALLOWED_ORIGINS` in `wrangler.toml` and run `npx wrangler deploy` again.
