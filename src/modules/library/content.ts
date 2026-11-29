import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { CATEGORIES, KINDS, RINGS, STATUSES } from './lib/taxonomy';

/**
 * Hidden "Library" (books & ideas radar). Content is still validated at build
 * time but no page routes to it. See ./README.md to bring it back.
 */
export const libraryCollection = defineCollection({
  loader: glob({ base: './src/content/library', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    description: z.string().default(''),
    pubDate: z.coerce.date(),
    status: z.enum(STATUSES).default('draft'),
    kind: z.enum(KINDS).default('idea'),
    category: z.enum(CATEGORIES),
    ring: z.enum(RINGS).optional(),
    attribution: z.string().optional(),
    related: z.array(z.string()).default([]),
  }),
});
