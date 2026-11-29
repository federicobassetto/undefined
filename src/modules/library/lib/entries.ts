import { getCollection } from 'astro:content';
import { CATEGORIES, type Category } from './taxonomy';

/** Categories that currently have at least one published radar blip */
export async function categoriesWithPublishedRadar(): Promise<Category[]> {
  const entries = await getCollection('library');
  return CATEGORIES.filter((category) =>
    entries.some(
      (entry) =>
        entry.data.status === 'published' &&
        entry.data.category === category &&
        entry.data.ring,
    ),
  );
}
