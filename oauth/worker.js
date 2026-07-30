/**
 * Decap CMS GitHub OAuth proxy (Cloudflare Worker).
 *
 * Secrets live in the Worker dashboard — never commit them, never put them
 * on the static GitHub Pages site.
 *
 * Env secrets:
 *   GITHUB_CLIENT_ID
 *   GITHUB_CLIENT_SECRET
 *   ALLOWED_LOGIN (optional, e.g. federicobassetto)
 */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors() });
    }

    if (url.pathname === '/' || url.pathname === '/auth') {
      return authorize(url, env);
    }

    if (url.pathname === '/callback') {
      return callback(url, env);
    }

    return new Response('Not found', { status: 404 });
  },
};

function cors() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function authorize(url, env) {
  const provider = url.searchParams.get('provider');
  if (provider && provider !== 'github') {
    return new Response(`Unsupported provider: ${provider}`, { status: 400 });
  }

  const authUrl = new URL('https://github.com/login/oauth/authorize');
  authUrl.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
  authUrl.searchParams.set('scope', 'repo,user');
  authUrl.searchParams.set('redirect_uri', `${url.origin}/callback`);

  return Response.redirect(authUrl.toString(), 302);
}

async function callback(url, env) {
  const code = url.searchParams.get('code');
  if (!code) {
    return htmlPage('error', { error: url.searchParams.get('error') || 'missing code' });
  }

  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': 'undefined-decap-oauth',
    },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
    }),
  });

  const result = await tokenRes.json();
  if (result.error || !result.access_token) {
    return htmlPage('error', {
      error: result.error_description || result.error || 'token exchange failed',
    });
  }

  if (env.ALLOWED_LOGIN) {
    const userRes = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${result.access_token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'undefined-decap-oauth',
      },
    });
    const user = await userRes.json();
    if (user.login !== env.ALLOWED_LOGIN) {
      return htmlPage('error', {
        error: `${user.login} is not allowed to edit this site`,
      });
    }
  }

  return htmlPage('success', {
    token: result.access_token,
    provider: 'github',
  });
}

function htmlPage(status, content) {
  const message = `authorization:github:${status}:${JSON.stringify(content)}`;
  const body = `<!DOCTYPE html>
<html lang="en">
  <body>
    <p>Completing GitHub login…</p>
    <script>
      (function () {
        var msg = ${JSON.stringify(message)};
        function receiveMessage(event) {
          window.opener.postMessage(msg, event.origin);
          window.removeEventListener('message', receiveMessage, false);
        }
        window.addEventListener('message', receiveMessage, false);
        window.opener.postMessage('authorizing:github', '*');
      })();
    </script>
  </body>
</html>`;

  return new Response(body, {
    status: status === 'success' ? 200 : 401,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      ...cors(),
    },
  });
}
