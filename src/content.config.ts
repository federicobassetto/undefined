import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { libraryCollection } from './modules/library/content';

/**
 * Blog posts, one folder per language: src/content/blog/<locale>/<slug>.md
 * Edited from Pages CMS (.pages.yml) or by hand.
 */
const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional().default(''),
    pubDate: z.coerce.date(),
    draft: z.boolean().default(true),
  }),
});

export const collections = { blog, library: libraryCollection };
