/**
 * Shared React Flow pieces for the idea map: node + edge renderers and
 * conversion between the stored JSON (ideas.json) and React Flow state.
 * Used by the public map, the in-post preview and the admin editor.
 */
import {
  BaseEdge,
  EdgeLabelRenderer,
  Handle,
  NodeResizeControl,
  ResizeControlVariant,
  MarkerType,
  Position,
  getBezierPath,
  useInternalNode,
  type Edge,
  type EdgeProps,
  type InternalNode,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import type { Effect, IdeaEdgeData, IdeaMapData, IdeaNodeData, IdeaSize } from './types';

export type IdeaFlowNode = Node<
  { label: string; description?: string; posts: string[]; size?: IdeaSize; dim?: boolean; focus?: boolean },
  'idea'
>;
export type IdeaFlowEdge = Edge<{ effect: Effect; note?: string; dim?: boolean }, 'effect'>;

/* ---------- Node ---------- */

export function IdeaNode({ data, selected, width }: NodeProps<IdeaFlowNode>) {
  return (
    <div
      className={[
        'idea-node',
        `size-${data.size ?? 'm'}`,
        width && 'has-width',
        selected && 'is-selected',
        data.focus && 'is-focus',
        data.dim && 'is-dim',
        data.posts.length > 0 && 'has-posts',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Target covers the node so a drag can be dropped anywhere on it. */}
      <Handle type="target" position={Position.Top} className="idea-handle-target" />
      <span>{data.label}</span>
      <Handle type="source" position={Position.Right} className="idea-handle-source" title="Drag to connect" />
      {/* Editor only (hidden on the public map via CSS): drag the right edge to change the width. */}
      {selected && <NodeResizeControl position="right" variant={ResizeControlVariant.Line} className="idea-resize" minWidth={80} maxWidth={420} />}
    </div>
  );
}

/* ---------- Floating edge (attaches to the nearest side of each node) ---------- */

function center(n: InternalNode) {
  const w = n.measured.width ?? 0;
  const h = n.measured.height ?? 0;
  return { x: n.internals.positionAbsolute.x + w / 2, y: n.internals.positionAbsolute.y + h / 2, w, h };
}

/** Point where the line between the two node centres crosses `node`'s border. */
function intersection(node: InternalNode, other: InternalNode) {
  const a = center(node);
  const b = center(other);
  const w = a.w / 2;
  const h = a.h / 2;
  const xx1 = (b.x - a.x) / (2 * w) - (b.y - a.y) / (2 * h);
  const yy1 = (b.x - a.x) / (2 * w) + (b.y - a.y) / (2 * h);
  const k = 1 / (Math.abs(xx1) + Math.abs(yy1) || 1);
  const xx3 = k * xx1;
  const yy3 = k * yy1;
  return { x: w * (xx3 + yy3) + a.x, y: h * (-xx3 + yy3) + a.y };
}

function sideOf(node: InternalNode, p: { x: number; y: number }) {
  const { x, y } = node.internals.positionAbsolute;
  const w = node.measured.width ?? 0;
  const h = node.measured.height ?? 0;
  if (Math.abs(p.x - x) < 1) return Position.Left;
  if (Math.abs(p.x - (x + w)) < 1) return Position.Right;
  if (Math.abs(p.y - y) < 1) return Position.Top;
  if (Math.abs(p.y - (y + h)) < 1) return Position.Bottom;
  return Position.Top;
}

const EFFECT_SIGN: Record<Effect, string> = { increases: '', decreases: '−', 'leads-to': '' };

export function EffectEdge({ id, source, target, data, markerEnd, selected }: EdgeProps<IdeaFlowEdge>) {
  const s = useInternalNode(source);
  const t = useInternalNode(target);
  if (!s || !t) return null;

  const sp = intersection(s, t);
  const tp = intersection(t, s);
  const [path, lx, ly] = getBezierPath({
    sourceX: sp.x,
    sourceY: sp.y,
    sourcePosition: sideOf(s, sp),
    targetX: tp.x,
    targetY: tp.y,
    targetPosition: sideOf(t, tp),
  });
  const effect = data?.effect ?? 'increases';
  const sign = EFFECT_SIGN[effect];
  const label = [sign, data?.note].filter(Boolean).join(' ');

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        className={['effect-edge', `effect-${effect}`, selected && 'is-selected', data?.dim && 'is-dim'].filter(Boolean).join(' ')}
      />
      {label && (
        <EdgeLabelRenderer>
          <div
            className={['edge-label', `effect-${effect}`, data?.dim && 'is-dim'].filter(Boolean).join(' ')}
            style={{ transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px)` }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const nodeTypes = { idea: IdeaNode };
export const edgeTypes = { effect: EffectEdge };

export const defaultEdgeOptions = {
  type: 'effect' as const,
  markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
};

/* ---------- Conversion ---------- */

export function toFlowNode(n: IdeaNodeData): IdeaFlowNode {
  return {
    id: n.id,
    type: 'idea',
    position: { x: n.x, y: n.y },
    ...(n.w ? { width: n.w } : {}),
    data: { label: n.label, description: n.description ?? '', posts: n.posts ?? [], size: n.size },
  };
}

export function toFlowEdge(e: IdeaEdgeData): IdeaFlowEdge {
  return {
    ...defaultEdgeOptions,
    id: e.id,
    source: e.source,
    target: e.target,
    data: { effect: e.effect ?? 'increases', note: e.note },
  };
}

export function toFlow(data: IdeaMapData) {
  return { nodes: data.nodes.map(toFlowNode), edges: data.edges.map(toFlowEdge) };
}

export function fromFlow(nodes: IdeaFlowNode[], edges: IdeaFlowEdge[]): IdeaMapData {
  return {
    nodes: nodes.map((n) => {
      const out: IdeaNodeData = {
        id: n.id,
        label: n.data.label,
        description: n.data.description ?? '',
        x: Math.round(n.position.x),
        y: Math.round(n.position.y),
        posts: n.data.posts ?? [],
      };
      if (n.data.size && n.data.size !== 'm') out.size = n.data.size;
      if (n.width) out.w = Math.round(n.width);
      return out;
    }),
    edges: edges.map((e) => {
      const out: IdeaEdgeData = { id: e.id, source: e.source, target: e.target, effect: e.data?.effect ?? 'increases' };
      if (e.data?.note) out.note = e.data.note;
      return out;
    }),
  };
}

/** Ids of `ids` plus every node directly connected to them. */
export function withNeighbours(data: IdeaMapData, ids: string[]) {
  const set = new Set(ids);
  for (const e of data.edges) {
    if (ids.includes(e.source)) set.add(e.target);
    if (ids.includes(e.target)) set.add(e.source);
  }
  return set;
}
