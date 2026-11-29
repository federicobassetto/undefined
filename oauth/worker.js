/**
 * GitHub sign-in for /admin (Cloudflare Worker, free plan).
 *
 * Why this exists: exchanging GitHub's login code for a token needs a client
 * secret, which can't live in a static site. This worker holds the secret,
 * signs you in, refuses anyone who isn't ALLOWED_LOGIN, and hands the token
 * only to the site origins listed in ALLOWED_ORIGINS.
 *
 * Use a GitHub *App* (not an OAuth App): its tokens are limited to the repos
 * the app is installed on (just `undefined`) and expire after 8 hours.
 *
 * Secrets (npx wrangler secret put …): GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET
 * Vars (wrangler.toml):                 ALLOWED_LOGIN, ALLOWED_ORIGINS
 */

const UA = 'undefined-admin-auth';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/auth') return authorize(url, env);
    if (url.pathname === '/callback') return callback(request, url, env);
    return new Response('Not found', { status: 404 });
  },
};

function authorize(url, env) {
  const state = crypto.randomUUID();
  const gh = new URL('https://github.com/login/oauth/authorize');
  gh.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
  gh.searchParams.set('redirect_uri', `${url.origin}/callback`);
  gh.searchParams.set('state', state);
  return new Response(null, {
    status: 302,
    headers: {
      Location: gh.toString(),
      'Set-Cookie': `__Host-state=${state}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=600`,
    },
  });
}

async function callback(request, url, env) {
  const cookie = request.headers.get('Cookie') ?? '';
  const expected = /(?:^|;\s*)__Host-state=([^;]+)/.exec(cookie)?.[1];
  if (!expected || expected !== url.searchParams.get('state')) {
    return page(env, { error: 'Login expired or was tampered with. Please try again.' });
  }
  const code = url.searchParams.get('code');
  if (!code) return page(env, { error: url.searchParams.get('error_description') ?? 'Login was cancelled.' });

  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': UA },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${url.origin}/callback`,
    }),
  });
  const result = await tokenRes.json();
  if (!result.access_token) {
    return page(env, { error: result.error_description ?? 'GitHub did not return a token.' });
  }

  const user = await fetch('https://api.github.com/user', {
    headers: { Authorization: `Bearer ${result.access_token}`, Accept: 'application/vnd.github+json', 'User-Agent': UA },
  }).then((r) => r.json());

  if (!env.ALLOWED_LOGIN || user.login !== env.ALLOWED_LOGIN) {
    return page(env, { error: `${user.login ?? 'This account'} is not allowed to edit this site.` });
  }
  return page(env, { token: result.access_token });
}

/** Sends the result to the window that opened the login popup — only if it's one of our sites. */
function page(env, payload) {
  const origins = (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const msg = { type: 'undefined-auth', ...payload };
  const body = `<!doctype html><meta charset="utf-8"><title>Signing in…</title>
<body style="font:15px system-ui;padding:40px;color:#333">
<p>${payload.error ? escapeHtml(payload.error) : 'Signed in. You can close this window.'}</p>
<script>
  (function () {
    var msg = ${JSON.stringify(msg)};
    var origins = ${JSON.stringify(origins)};
    if (window.opener) origins.forEach(function (o) { window.opener.postMessage(msg, o); });
    if (!msg.error) setTimeout(function () { window.close(); }, 300);
  })();
</script>`;
  return new Response(body, {
    status: payload.error ? 401 : 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Set-Cookie': '__Host-state=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0',
      'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'",
    },
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
