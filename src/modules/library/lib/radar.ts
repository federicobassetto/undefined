import type { Category, Ring } from './taxonomy';
import { RINGS, ringIndex } from './taxonomy';

export type RadarBlip = {
  id: string;
  number: number;
  title: string;
  href: string;
  ring: Ring;
  dateLabel: string;
  description: string;
};

export type LaidOutBlip = RadarBlip & {
  angle: number;
  r: number;
  x: number;
  y: number;
};

/** Leave a wedge unused (near the ring-key corner) so labels can breathe. */
const LABEL_WEDGE = 0.95;

/**
 * Ring outer radii (0..1). Every ring keeps a hard minimum band width;
 * leftover radius goes to busier rings. No ring collapses to a hairline.
 */
export function ringBoundaries(blips: RadarBlip[]): number[] {
  const counts = RINGS.map((ring) => blips.filter((b) => b.ring === ring).length);
  const n = RINGS.length;
  const minShare = 0.28;
  const remaining = Math.max(0, 1 - minShare * n);
  const totalCount = counts.reduce((a, b) => a + b, 0) || 1;
  const shares = counts.map((c) => minShare + (remaining * c) / totalCount);

  const boundaries: number[] = [];
  let acc = 0;
  for (const share of shares) {
    acc += share;
    boundaries.push(acc);
  }
  boundaries[boundaries.length - 1] = 1;
  return boundaries;
}

/**
 * Spread blips evenly within each ring.
 * Each ring gets a phase offset so stacks don't align on the same ray.
 */
export function layoutBlips(blips: RadarBlip[]): LaidOutBlip[] {
  const usable = Math.PI * 2 - LABEL_WEDGE;
  const start = Math.PI + LABEL_WEDGE / 2;
  const boundaries = ringBoundaries(blips);

  const byRing = new Map<Ring, RadarBlip[]>();
  for (const ring of RINGS) byRing.set(ring, []);
  for (const blip of blips) byRing.get(blip.ring)?.push(blip);

  const laidOut: LaidOutBlip[] = [];

  for (const ring of RINGS) {
    const items = byRing.get(ring) ?? [];
    const n = items.length;
    if (n === 0) continue;

    const iRing = ringIndex(ring);
    const inner = iRing === 0 ? 0 : boundaries[iRing - 1]!;
    const outer = boundaries[iRing]!;
    const mid = (inner + outer) / 2;
    const band = (outer - inner) / 2;
    const phase = (iRing * usable) / (Math.max(n, 1) * 3);

    items.forEach((blip, i) => {
      const angle = start + phase + ((i + 0.5) / n) * usable;
      const stagger =
        n > 3 ? ((i % 2) * 2 - 1) * band * 0.35 : n > 1 ? ((i % 2) * 2 - 1) * band * 0.18 : 0;
      const r = Math.min(outer - 0.06, Math.max(inner + 0.12, mid + stagger));
      laidOut.push({
        ...blip,
        angle,
        r,
        x: Math.cos(angle) * r,
        y: Math.sin(angle) * r,
      });
    });
  }

  return laidOut.sort((a, b) => a.number - b.number);
}

export function blipsForCategory(
  entries: {
    id: string;
    data: {
      title: string;
      description?: string;
      category: Category;
      ring?: Ring;
      pubDate: Date;
      status?: 'draft' | 'published';
    };
  }[],
  category: Category,
  hrefFor: (id: string) => string,
): RadarBlip[] {
  const filtered = entries
    .filter(
      (e) =>
        e.data.status === 'published' &&
        e.data.category === category &&
        e.data.ring &&
        RINGS.includes(e.data.ring),
    )
    .sort((a, b) => a.data.title.localeCompare(b.data.title));

  return filtered.map((e, i) => ({
    id: e.id,
    number: i + 1,
    title: e.data.title,
    href: hrefFor(e.id),
    ring: e.data.ring!,
    dateLabel: e.data.pubDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    description: e.data.description?.trim() || 'Short description placeholder.',
  }));
}
