/** Minimal GitHub REST helpers used by /admin. The token never leaves the browser. */
import { REPO } from '../../site.config';

const API = 'https://api.github.com';

export class GitHubError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function gh<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.headers ?? {}),
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    let msg = res.statusText;
    try {
      msg = (await res.json()).message ?? msg;
    } catch {}
    throw new GitHubError(res.status, msg);
  }
  return res.json() as Promise<T>;
}

export const getUser = (token: string) => gh<{ login: string; avatar_url: string }>(token, '/user');

export const getRepoPermissions = (token: string) =>
  gh<{ permissions?: { push?: boolean } }>(token, `/repos/${REPO.owner}/${REPO.name}`).then((r) => r.permissions ?? {});

const utf8ToB64 = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const b64ToUtf8 = (b: string) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

/** Latest version of a file on the branch (null if it doesn't exist yet). */
export async function readFile(token: string, path: string) {
  try {
    const f = await gh<{ content: string; sha: string }>(
      token,
      `/repos/${REPO.owner}/${REPO.name}/contents/${path}?ref=${encodeURIComponent(REPO.branch)}`,
    );
    return { text: b64ToUtf8(f.content), sha: f.sha };
  } catch (e) {
    if (e instanceof GitHubError && e.status === 404) return null;
    throw e;
  }
}

/** Commit a file. `sha` must be the version you loaded, so concurrent edits are never overwritten. */
export async function writeFile(token: string, path: string, text: string, sha: string | undefined, message: string) {
  const r = await gh<{ content: { sha: string }; commit: { html_url: string } }>(
    token,
    `/repos/${REPO.owner}/${REPO.name}/contents/${path}`,
    {
      method: 'PUT',
      body: JSON.stringify({ message, content: utf8ToB64(text), sha, branch: REPO.branch }),
    },
  );
  return { sha: r.content.sha, url: r.commit.html_url };
}
