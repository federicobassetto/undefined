export type GraphNode = {
  id: string;
  title: string;
  href: string;
};

export type GraphEdge = {
  source: string;
  target: string;
};

export type GraphData = {
  nodes: GraphNode[];
  edges: GraphEdge[];
};

export function buildGraph(
  posts: { id: string; data: { title: string; related?: string[] } }[],
  hrefFor: (id: string) => string,
): GraphData {
  const ids = new Set(posts.map((p) => p.id));
  const nodes: GraphNode[] = posts.map((p) => ({
    id: p.id,
    title: p.data.title,
    href: hrefFor(p.id),
  }));

  const edgeKeys = new Set<string>();
  const edges: GraphEdge[] = [];

  for (const post of posts) {
    for (const target of post.data.related ?? []) {
      if (!ids.has(target) || target === post.id) continue;
      const key = [post.id, target].sort().join('::');
      if (edgeKeys.has(key)) continue;
      edgeKeys.add(key);
      edges.push({ source: post.id, target });
    }
  }

  return { nodes, edges };
}
