/** Shared vocabulary for entries. Views (radar, list, charts…) read these fields. */

export const KINDS = [
  'book',
  'person',
  'material',
  'post',
  'idea',
  'data',
] as const;

export type Kind = (typeof KINDS)[number];

export const CATEGORIES = [
  'politics',
  'philosophy',
  'psychology',
  'work',
  'history',
  'novels',
  'travel',
  'health',
  'motivation',
  'controversial',
] as const;

export type Category = (typeof CATEGORIES)[number];

/** Rings in use. (trial can return later) Personal mapping: + adopt, - assess, x hold */
export const RINGS = ['adopt', 'assess', 'hold'] as const;

export type Ring = (typeof RINGS)[number];

export const STATUSES = ['draft', 'published'] as const;

export type Status = (typeof STATUSES)[number];

export const KIND_LABELS: Record<Kind, string> = {
  book: 'Book',
  person: 'Person',
  material: 'Material',
  post: 'Post',
  idea: 'Idea',
  data: 'Data',
};

export const CATEGORY_LABELS: Record<Category, string> = {
  politics: 'Politics',
  philosophy: 'Philosophy',
  psychology: 'Psychology',
  work: 'Work',
  history: 'History',
  novels: 'Novels',
  travel: 'Travel & Cultures',
  health: 'Health',
  motivation: 'Motivation',
  controversial: 'Controversial',
};

export const RING_LABELS: Record<Ring, string> = {
  adopt: 'Adopt',
  assess: 'Assess',
  hold: 'Hold',
};

export const RING_HINTS: Record<Ring, string> = {
  adopt: 'Ideas you stand behind',
  assess: 'Not fully convinced — still weighing',
  hold: 'Do not endorse',
};

/** Ring index 0 = adopt (center), last = hold (rim) */
export function ringIndex(ring: Ring): number {
  return RINGS.indexOf(ring);
}
