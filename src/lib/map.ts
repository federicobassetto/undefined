import ideas from '../content/map/ideas.json';
import type { IdeaMapData, PostRef } from '../components/map/types';
import { getPosts, postSlug, postUrl, type Post } from './blog';

export const mapData = ideas as IdeaMapData;

export const mapUrl = () => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/idea-map/`;

export const toPostRefs = (posts: Post[]): PostRef[] =>
  posts.map((p) => ({ slug: postSlug(p), title: p.data.title, url: postUrl(p), draft: p.data.draft }));

export async function getPostRefs() {
  return toPostRefs(await getPosts());
}

/** Ideas that list this post. */
export const ideasForPost = (slug: string) => mapData.nodes.filter((n) => n.posts?.includes(slug));
