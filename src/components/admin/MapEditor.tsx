/** Admin idea map editor: draw ideas and arrows, link ideas to Blog posts, save to the repo. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import '../map/map.css';
import { defaultEdgeOptions, edgeTypes, fromFlow, nodeTypes, toFlow, type IdeaFlowEdge, type IdeaFlowNode } from '../map/flow';
import { EFFECT_LABELS, SIZE_LABELS, type Effect, type IdeaMapData, type IdeaSize, type PostRef } from '../map/types';
import { REPO } from '../../site.config';
import { GitHubError, readFile, writeFile } from './github';

interface Props {
  token: string;
  initialData: IdeaMapData;
  posts: PostRef[];
}

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'idea';

const serialize = (d: IdeaMapData) => JSON.stringify(d, null, 2) + '\n';

function Editor({ token, initialData, posts }: Props) {
  const flow = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState<IdeaFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<IdeaFlowEdge>([]);
  const [sha, setSha] = useState<string | undefined>();
  const [saved, setSaved] = useState('');
  const [status, setStatus] = useState<{ text: string; tone?: 'error' | 'ok' } | null>({ text: 'Loading latest map…' });
  const [busy, setBusy] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const file = await readFile(token, REPO.mapPath);
      const data: IdeaMapData = file ? JSON.parse(file.text) : initialData;
      const f = toFlow(data);
      setNodes(f.nodes);
      setEdges(f.edges);
      setSha(file?.sha);
      setSaved(serialize(fromFlow(f.nodes, f.edges)));
      setStatus(null);
      setTimeout(() => flow.fitView({ padding: 0.2, maxZoom: 1 }), 50);
    } catch (e) {
      setStatus({ text: `Couldn't load the map: ${(e as Error).message}`, tone: 'error' });
    } finally {
      setBusy(false);
    }
  }, [token, initialData, setNodes, setEdges, flow]);

  useEffect(() => {
    load();
  }, [load]);

  const current = useMemo(() => serialize(fromFlow(nodes, edges)), [nodes, edges]);
  const dirty = saved !== '' && current !== saved;

  // Don't keep showing "Saved" once there are new changes.
  useEffect(() => {
    if (dirty) setStatus((s) => (s?.tone === 'ok' ? null : s));
  }, [dirty]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  /** New ideas get a readable, stable id from their name when first saved (used in ?focus= links). */
  const finalizeIds = () => {
    const taken = new Set(nodes.filter((n) => !n.id.startsWith('new-idea')).map((n) => n.id));
    const remap = new Map<string, string>();
    for (const n of nodes) {
      if (!n.id.startsWith('new-idea')) continue;
      let id = slugify(n.data.label);
      for (let i = 2; taken.has(id); i++) id = `${slugify(n.data.label)}-${i}`;
      taken.add(id);
      remap.set(n.id, id);
    }
    const ns = nodes.map((n) => (remap.has(n.id) ? { ...n, id: remap.get(n.id)! } : n));
    const es = edges.map((e) => ({ ...e, source: remap.get(e.source) ?? e.source, target: remap.get(e.target) ?? e.target }));
    if (remap.size) {
      setNodes(ns);
      setEdges(es);
    }
    return serialize(fromFlow(ns, es));
  };

  const save = async () => {
    setBusy(true);
    setStatus({ text: 'Saving…' });
    try {
      const text = finalizeIds();
      const r = await writeFile(token, REPO.mapPath, text, sha, 'Update idea map');
      setSha(r.sha);
      setSaved(text);
      setStatus({ text: 'Saved. The public idea map updates in about a minute.', tone: 'ok' });
    } catch (e) {
      const conflict = e instanceof GitHubError && (e.status === 409 || e.status === 422);
      setStatus({
        text: conflict
          ? 'The map changed on GitHub since you opened it. Reload to get the latest version (your unsaved changes will be lost).'
          : `Save failed: ${(e as Error).message}`,
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const addIdea = (pos?: { x: number; y: number }) => {
    const rect = wrapper.current?.getBoundingClientRect();
    const position =
      pos ?? flow.screenToFlowPosition({ x: (rect?.left ?? 0) + (rect?.width ?? 0) / 2, y: (rect?.top ?? 0) + (rect?.height ?? 0) / 2 });
    const ids = new Set(nodes.map((n) => n.id));
    let id = 'new-idea';
    for (let i = 2; ids.has(id); i++) id = `new-idea-${i}`;
    setNodes((ns) => [
      ...ns.map((n) => ({ ...n, selected: false })),
      { id, type: 'idea', position, selected: true, data: { label: 'New idea', description: '', posts: [] } },
    ]);
    setEdges((es) => es.map((e) => ({ ...e, selected: false })));
  };

  const onConnect = useCallback(
    (c: Connection) => {
      if (c.source === c.target) return;
      setEdges((es) =>
        addEdge({ ...c, ...defaultEdgeOptions, id: `e-${Date.now().toString(36)}`, data: { effect: 'increases' as Effect } }, es),
      );
    },
    [setEdges],
  );

  const selNode = nodes.find((n) => n.selected);
  const selEdge = !selNode ? edges.find((e) => e.selected) : undefined;
  const label = (id: string) => nodes.find((n) => n.id === id)?.data.label ?? id;

  const patchNode = (id: string, data: Partial<IdeaFlowNode['data']>) =>
    setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...data } } : n)));
  const patchEdge = (id: string, data: Partial<NonNullable<IdeaFlowEdge['data']>>) =>
    setEdges((es) => es.map((e) => (e.id === id ? { ...e, data: { effect: 'increases', ...e.data, ...data } } : e)));

  const renameNode = (id: string, newLabel: string) => patchNode(id, { label: newLabel });

  const remove = () => {
    if (selNode) {
      setNodes((ns) => ns.filter((n) => n.id !== selNode.id));
      setEdges((es) => es.filter((e) => e.source !== selNode.id && e.target !== selNode.id));
    } else if (selEdge) {
      setEdges((es) => es.filter((e) => e.id !== selEdge.id));
    }
  };

  return (
    <div className="editor">
      <div className="editor-toolbar">
        <button className="btn" onClick={() => addIdea()} disabled={busy}>
          + Add idea
        </button>
        <button className="btn ghost" onClick={load} disabled={busy}>
          Reload
        </button>
        <span className="spacer" />
        {status && <span className={`status ${status.tone ?? ''}`}>{status.text}</span>}
        {!status && dirty && <span className="status">Unsaved changes</span>}
        <button className="btn primary" onClick={save} disabled={busy || !dirty}>
          Save
        </button>
      </div>

      <div className="editor-body">
        <div className="idea-map is-editing" ref={wrapper} style={{ width: "100%", height: "100%" }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            defaultEdgeOptions={defaultEdgeOptions}
            connectionRadius={70}
            deleteKeyCode={['Backspace', 'Delete']}
            zoomOnDoubleClick={false}
            onPaneClick={(ev) => {
              if (ev.detail === 2) addIdea(flow.screenToFlowPosition({ x: ev.clientX, y: ev.clientY }));
            }}
            minZoom={0.2}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={24} size={1} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        <aside className="editor-panel">
          {selNode ? (
            <>
              <h2>Idea</h2>
              <label>
                Name
                <input value={selNode.data.label} onChange={(e) => renameNode(selNode.id, e.target.value)} autoFocus />
              </label>
              <label>
                Text size
                <select
                  value={selNode.data.size ?? 'm'}
                  onChange={(e) => patchNode(selNode.id, { size: e.target.value as IdeaSize })}
                >
                  {(Object.keys(SIZE_LABELS) as IdeaSize[]).map((k) => (
                    <option key={k} value={k}>
                      {SIZE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>
              <p className="muted small">
                Box width: drag the idea's right edge.{' '}
                {selNode.width ? (
                  <button
                    className="linklike"
                    onClick={() => setNodes((ns) => ns.map((n) => (n.id === selNode.id ? { ...n, width: undefined, height: undefined } : n)))}
                  >
                    Reset to automatic
                  </button>
                ) : null}
              </p>
              <label>
                Short description
                <textarea
                  rows={4}
                  value={selNode.data.description ?? ''}
                  onChange={(e) => patchNode(selNode.id, { description: e.target.value })}
                />
              </label>
              <fieldset>
                <legend>Blog posts about this idea</legend>
                {posts.length === 0 && <p className="muted small">No posts yet.</p>}
                {posts.map((p) => (
                  <label key={p.slug} className="check">
                    <input
                      type="checkbox"
                      checked={selNode.data.posts.includes(p.slug)}
                      onChange={(e) =>
                        patchNode(selNode.id, {
                          posts: e.target.checked
                            ? [...selNode.data.posts, p.slug]
                            : selNode.data.posts.filter((s) => s !== p.slug),
                        })
                      }
                    />
                    <span>
                      {p.title}
                      {p.draft && <em className="muted"> (draft)</em>}
                    </span>
                  </label>
                ))}
              </fieldset>
              <p className="muted small">id: {selNode.id}</p>
              <button className="btn danger" onClick={remove}>
                Delete idea
              </button>
            </>
          ) : selEdge ? (
            <>
              <h2>Arrow</h2>
              <p className="small">
                <strong>{label(selEdge.source)}</strong> → <strong>{label(selEdge.target)}</strong>
              </p>
              <label>
                Effect
                <select
                  value={selEdge.data?.effect ?? 'increases'}
                  onChange={(e) => patchEdge(selEdge.id, { effect: e.target.value as Effect })}
                >
                  {(Object.keys(EFFECT_LABELS) as Effect[]).map((k) => (
                    <option key={k} value={k}>
                      {EFFECT_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Note on the arrow (optional)
                <input value={selEdge.data?.note ?? ''} onChange={(e) => patchEdge(selEdge.id, { note: e.target.value })} />
              </label>
              <button className="btn danger" onClick={remove}>
                Delete arrow
              </button>
            </>
          ) : (
            <>
              <h2>How to edit</h2>
              <ul className="help">
                <li><strong>Add an idea:</strong> “+ Add idea” or double-click the canvas.</li>
                <li><strong>Connect:</strong> drag from the blue dot on an idea onto another idea.</li>
                <li><strong>Edit:</strong> click an idea or arrow to edit it here.</li>
                <li><strong>Resize:</strong> select an idea, then drag its right edge or change its text size.</li>
                <li><strong>Delete:</strong> select it and press Backspace.</li>
                <li><strong>Link to the Blog:</strong> select an idea and tick its posts.</li>
                <li>Nothing is public until you press <strong>Save</strong>.</li>
              </ul>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function MapEditor(props: Props) {
  return (
    <ReactFlowProvider>
      <Editor {...props} />
    </ReactFlowProvider>
  );
}
