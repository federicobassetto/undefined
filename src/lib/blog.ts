import { getCollection, type CollectionEntry } from 'astro:content';
import { SITE } from '../site.config';

export type Post = CollectionEntry<'blog'>;

/** Drafts are visible in `npm run dev` only. */
export async function getPosts(locale = SITE.locale): Promise<Post[]> {
  const posts = await getCollection(
    'blog',
    (p) => p.id.startsWith(`${locale}/`) && (import.meta.env.DEV || !p.data.draft),
  );
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

/** 'en/my-post' → 'my-post' */
export const postSlug = (p: Post) => p.id.split('/').slice(1).join('/');

export const postUrl = (p: Post) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/blog/${postSlug(p)}/`;

export function readingMinutes(body = '') {
  return Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 230));
}

export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', day: 'numeric' });
