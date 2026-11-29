export type Effect = 'increases' | 'decreases' | 'leads-to';

export interface IdeaNodeData {
  id: string;
  label: string;
  description?: string;
  x: number;
  y: number;
  /** Blog post slugs this idea is discussed in */
  posts?: string[];
}

export interface IdeaEdgeData {
  id: string;
  source: string;
  target: string;
  effect?: Effect;
  note?: string;
}

export interface IdeaMapData {
  nodes: IdeaNodeData[];
  edges: IdeaEdgeData[];
}

export interface PostRef {
  slug: string;
  title: string;
  url: string;
  draft?: boolean;
}

export const EFFECT_LABELS: Record<Effect, string> = {
  increases: 'increases (+)',
  decreases: 'decreases (−)',
  'leads-to': 'leads to',
};
