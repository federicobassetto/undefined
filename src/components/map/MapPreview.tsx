/** Small, static preview of part of the idea map (inside Blog posts and on the home page). */
import { useMemo } from 'react';
import { ReactFlow, ReactFlowProvider } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './map.css';
import { defaultEdgeOptions, edgeTypes, nodeTypes, toFlow, withNeighbours } from './flow';
import type { IdeaMapData } from './types';

interface Props {
  data: IdeaMapData;
  /** Ideas to highlight; their direct neighbours are shown too. Empty = whole map. */
  focus?: string[];
  /** Link target for clicks, e.g. /undefined/idea-map/ */
  mapUrl: string;
}

export default function MapPreview({ data, focus = [], mapUrl }: Props) {
  const { nodes, edges } = useMemo(() => {
    const keep = focus.length ? withNeighbours(data, focus) : null;
    const sub: IdeaMapData = keep
      ? {
          nodes: data.nodes.filter((n) => keep.has(n.id)),
          edges: data.edges.filter((e) => keep.has(e.source) && keep.has(e.target)),
        }
      : data;
    const flow = toFlow(sub);
    flow.nodes.forEach((n) => (n.data.focus = focus.includes(n.id)));
    return flow;
  }, [data, focus]);

  const go = (id?: string) => {
    window.location.href = id ? `${mapUrl}?focus=${encodeURIComponent(id)}` : mapUrl;
  };

  return (
    <ReactFlowProvider>
      <div className="idea-map is-preview" style={{ width: "100%", height: "100%" }} onClick={() => go(focus[0])} role="link" aria-label="Open in idea map">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          defaultEdgeOptions={defaultEdgeOptions}
          onNodeClick={(ev, n) => {
            ev.stopPropagation();
            go(n.id);
          }}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          panOnDrag={false}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          preventScrolling={false}
          fitView
          fitViewOptions={{ padding: 0.15, maxZoom: 1 }}
          minZoom={0.2}
          proOptions={{ hideAttribution: true }}
        />
      </div>
    </ReactFlowProvider>
  );
}
