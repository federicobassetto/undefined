/** Public, read-only idea map (/idea-map/). Click an idea to see its posts and links. */
import { useCallback, useMemo, useState } from "react";
import { Background, Controls, ReactFlow, ReactFlowProvider, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './map.css';
import { defaultEdgeOptions, edgeTypes, nodeTypes, toFlow, withNeighbours } from './flow';
import type { IdeaMapData, PostRef } from './types';

interface Props {
  data: IdeaMapData;
  posts: PostRef[];
}

function Inner({ data, posts }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  // When opened on a specific idea (?focus=), skip the initial "fit everything" so it doesn't undo the centering.
  const [initialFocus] = useState(() => {
    const f = new URLSearchParams(window.location.search).get('focus');
    return f && data.nodes.some((n) => n.id === f) ? f : null;
  });
  const flow = useReactFlow();
  const base = useMemo(() => toFlow(data), [data]);
  const postBySlug = useMemo(() => new Map(posts.map((p) => [p.slug, p])), [posts]);

  // Highlight the selected idea and its direct neighbours.
  const near = useMemo(() => (selected ? withNeighbours(data, [selected]) : null), [data, selected]);
  const nodes = useMemo(
    () =>
      base.nodes.map((n) => ({
        ...n,
        selected: n.id === selected,
        data: { ...n.data, dim: near ? !near.has(n.id) : false },
      })),
    [base.nodes, near, selected],
  );
  const edges = useMemo(
    () =>
      base.edges.map((e) => ({
        ...e,
        data: { ...e.data!, dim: selected ? e.source !== selected && e.target !== selected : false },
      })),
    [base.edges, selected],
  );

  const select = useCallback(
    (id: string | null, pan = true) => {
      setSelected(id);
      const url = new URL(window.location.href);
      if (id) url.searchParams.set('focus', id);
      else url.searchParams.delete('focus');
      history.replaceState(null, '', url);
      if (id && pan) {
        const n = flow.getNode(id);
        // Keep the idea in the visible area left of the side panel (desktop) or above it (mobile).
        const zoom = 1.1;
        const wide = window.innerWidth > 640;
        const dx = wide ? 180 / zoom : 0;
        const dy = wide ? 0 : (window.innerHeight * 0.28) / zoom;
        if (n) flow.setCenter(n.position.x + (n.measured?.width ?? 150) / 2 + dx, n.position.y + 20 + dy, { zoom, duration: 400 });
      }
    },
    [flow],
  );

  // ?focus=<idea-id> (used by "Open in idea map" links from posts).
  // Runs once React Flow has measured the nodes and done its initial fit.
  const onInit = useCallback(() => {
    if (initialFocus) requestAnimationFrame(() => select(initialFocus));
  }, [initialFocus, select]);

  const node = data.nodes.find((n) => n.id === selected);
  const causes = data.edges.filter((e) => e.target === selected);
  const effects = data.edges.filter((e) => e.source === selected);
  const label = (id: string) => data.nodes.find((n) => n.id === id)?.label ?? id;
  const linkedPosts = (node?.posts ?? []).map((s) => postBySlug.get(s)).filter((p): p is PostRef => !!p);
  const sign = (e: { effect?: string }) => (e.effect === 'decreases' ? '−' : e.effect === 'leads-to' ? '→' : '+');

  return (
    <div className="idea-map" style={{ width: "100%", height: "100%" }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        onNodeClick={(_, n) => select(n.id)}
        onPaneClick={() => select(null, false)}
        onInit={onInit}
        fitView={!initialFocus}
        fitViewOptions={{ padding: 0.2, maxZoom: 1 }}
        minZoom={0.2}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={24} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>

      {node ? (
        <aside className="map-panel" aria-live="polite">
          <button className="map-panel-close" onClick={() => select(null, false)} aria-label="Close">
            ×
          </button>
          <h2>{node.label}</h2>
          {node.description && <p className="desc">{node.description}</p>}

          <h3>Blog posts</h3>
          {linkedPosts.length ? (
            <ul>
              {linkedPosts.map((p) => (
                <li key={p.slug}>
                  <a href={p.url}>{p.title}</a>
                  {p.draft && <span className="draft-badge">draft</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="none">Nothing written about this yet.</p>
          )}

          {causes.length > 0 && (
            <>
              <h3>Caused by</h3>
              <ul className="links">
                {causes.map((e) => (
                  <li key={e.id}>
                    <button onClick={() => select(e.source)}>{label(e.source)}</button>
                    <span className="sign">{sign(e)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {effects.length > 0 && (
            <>
              <h3>Leads to</h3>
              <ul className="links">
                {effects.map((e) => (
                  <li key={e.id}>
                    <span className="sign">{sign(e)}</span>
                    <button onClick={() => select(e.target)}>{label(e.target)}</button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      ) : (
        <div className="map-hint">
          Click an idea to see what causes it, what it leads to, and what I've written about it.
          <span className="legend">
            <svg width="28" height="8" aria-hidden="true"><line x1="0" y1="4" x2="28" y2="4" stroke="currentColor" /></svg> increases
            <svg width="28" height="8" aria-hidden="true"><line x1="0" y1="4" x2="28" y2="4" stroke="currentColor" strokeDasharray="5 4" /></svg> decreases
            <i className="dot" /> has Blog posts
          </span>
        </div>
      )}
    </div>
  );
}

export default function IdeaMap(props: Props) {
  return (
    <ReactFlowProvider>
      <Inner {...props} />
    </ReactFlowProvider>
  );
}
