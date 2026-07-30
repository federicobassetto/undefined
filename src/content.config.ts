import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { CATEGORIES, KINDS, RINGS, STATUSES } from './lib/taxonomy';

/**
 * All site content lives here as Markdown.
 * Frontmatter is the shared model — radars, lists, and future charts read the same files.
 */
const entries = defineCollection({
  loader: glob({ base: './src/content/entries', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    description: z.string().default(''),
    pubDate: z.coerce.date(),
    status: z.enum(STATUSES).default('draft'),
    kind: z.enum(KINDS).default('idea'),
    category: z.enum(CATEGORIES),
    /** Radar ring — omit to hide from Ideas Radar but keep the entry for other views */
    ring: z.enum(RINGS).optional(),
    attribution: z.string().optional(),
    /** Manual links to other entry slugs (for future graph / related views) */
    related: z.array(z.string()).default([]),
  }),
});

export const collections = { entries };
