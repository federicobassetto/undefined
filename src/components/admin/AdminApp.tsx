/**
 * /admin — only opens after signing in with GitHub as ADMIN_LOGIN.
 *
 * Security model: this page is public static code; it holds no secrets.
 * Sign-in goes through the login worker (oauth/), which only hands a token to
 * ADMIN_LOGIN. Every change is a GitHub API call that GitHub itself rejects
 * unless the token has write access to the repo.
 */
import { useCallback, useEffect, useState } from 'react';
import { ADMIN_LOGIN, AUTH_URL, PAGES_CMS_URL, REPO } from '../../site.config';
import type { IdeaMapData, PostRef } from '../map/types';
import { getRepoPermissions, getUser } from './github';
import MapEditor from './MapEditor';
import './admin.css';

const KEY = 'undefined-admin-token';

type State =
  | { kind: 'checking' }
  | { kind: 'signed-out'; error?: string }
  | { kind: 'signed-in'; token: string; login: string; avatar: string };

export default function AdminApp({ initialData, posts }: { initialData: IdeaMapData; posts: PostRef[] }) {
  const [state, setState] = useState<State>({ kind: 'checking' });

  const verify = useCallback(async (token: string) => {
    setState({ kind: 'checking' });
    try {
      const user = await getUser(token);
      if (user.login !== ADMIN_LOGIN) throw new Error(`${user.login} is not allowed here.`);
      const perms = await getRepoPermissions(token);
      if (!perms.push) throw new Error(`This login can't write to ${REPO.owner}/${REPO.name}.`);
      sessionStorage.setItem(KEY, token);
      setState({ kind: 'signed-in', token, login: user.login, avatar: user.avatar_url });
    } catch (e) {
      sessionStorage.removeItem(KEY);
      setState({ kind: 'signed-out', error: (e as Error).message });
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem(KEY);
    if (saved) verify(saved);
    else setState({ kind: 'signed-out' });
  }, [verify]);

  const signIn = () => {
    if (!AUTH_URL) return;
    const authOrigin = new URL(AUTH_URL).origin;
    const popup = window.open(`${AUTH_URL}/auth`, 'undefined-github-login', 'width=600,height=720');
    const onMessage = (ev: MessageEvent) => {
      if (ev.origin !== authOrigin || ev.data?.type !== 'undefined-auth') return;
      window.removeEventListener('message', onMessage);
      popup?.close();
      if (ev.data.token) verify(ev.data.token);
      else setState({ kind: 'signed-out', error: ev.data.error ?? 'Sign-in failed.' });
    };
    window.addEventListener('message', onMessage);
  };

  const signOut = () => {
    sessionStorage.removeItem(KEY);
    setState({ kind: 'signed-out' });
  };

  if (state.kind !== 'signed-in') {
    return (
      <div className="admin-gate">
        <h1>Admin</h1>
        {state.kind === 'checking' ? (
          <p className="muted">Checking your GitHub login…</p>
        ) : !AUTH_URL ? (
          <p className="muted">
            GitHub sign-in isn't set up yet. Deploy the login worker in <code>oauth/</code> and put its URL in{' '}
            <code>AUTH_URL</code> in <code>src/site.config.ts</code> (see <code>oauth/README.md</code>).
          </p>
        ) : (
          <>
            <p className="muted">This area is only for the site owner.</p>
            <button className="btn primary" onClick={signIn}>
              Sign in with GitHub
            </button>
            {state.error && <p className="error">{state.error}</p>}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="admin">
      <div className="admin-bar">
        <strong>Admin</strong>
        <span className="muted">· Idea map editor</span>
        <span className="spacer" />
        <a className="btn" href={PAGES_CMS_URL} target="_blank" rel="noopener">
          Write a Blog post ↗
        </a>
        <img src={state.avatar} alt="" width={22} height={22} className="avatar" />
        <span className="muted">{state.login}</span>
        <button className="btn ghost" onClick={signOut}>
          Sign out
        </button>
      </div>
      <MapEditor token={state.token} initialData={initialData} posts={posts} />
    </div>
  );
}
