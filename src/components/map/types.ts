export type Effect = 'increases' | 'decreases' | 'leads-to';

export interface IdeaNodeData {
  id: string;
  label: string;
  description?: string;
  x: number;
  y: number;
  /** Blog post slugs this idea is discussed in */
  posts?: string[];
  /** Text size; omitted = medium */
  size?: IdeaSize;
  /** Box width in px, set by dragging its right edge in the editor; omitted = automatic */
  w?: number;
}

export type IdeaSize = 's' | 'm' | 'l';
export const SIZE_LABELS: Record<IdeaSize, string> = { s: 'Small', m: 'Medium', l: 'Large' };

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
