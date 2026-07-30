import type { Category, Ring } from './taxonomy';
import { RINGS, ringIndex } from './taxonomy';

export type RadarBlip = {
  id: string;
  number: number;
  title: string;
  href: string;
  ring: Ring;
  dateLabel: string;
  preview: string;
};

function angleFor(id: string, index: number, total: number): number {
  // Spread around the circle, but leave a wedge on the left for ring labels.
  const labelWedge = 0.7; // radians ~40°
  const usable = Math.PI * 2 - labelWedge;
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  const t = (index + 0.5) / Math.max(total, 1);
  const jitter = ((hash % 1000) / 1000 - 0.5) * (Math.PI / 14);
  // Start just after the left-side label wedge (π ± wedge/2), go clockwise-ish from top
  const start = Math.PI + labelWedge / 2;
  return start + t * usable + jitter;
}

function radiusInRing(ring: Ring, id: string): number {
  const i = ringIndex(ring);
  const inner = i / RINGS.length;
  const outer = (i + 1) / RINGS.length;
  let hash = 0;
  for (let n = 0; n < id.length; n++) hash = (hash * 17 + id.charCodeAt(n)) >>> 0;
  const t = 0.28 + ((hash % 1000) / 1000) * 0.45;
  return inner + (outer - inner) * t;
}

export function layoutBlips(blips: RadarBlip[]) {
  return blips.map((blip, index) => {
    const angle = angleFor(blip.id, index, blips.length);
    const r = radiusInRing(blip.ring, blip.id);
    return {
      ...blip,
      angle,
      r,
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r,
    };
  });
}

function excerpt(body: string, max = 220): string {
  const plain = body
    .replace(/^---[\s\S]*?---\s*/, '')
    .replace(/[#>*_`\[\]()!-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain) return '';
  if (plain.length <= max) return plain;
  return `${plain.slice(0, max - 1)}…`;
}

export function blipsForCategory(
  entries: {
    id: string;
    body?: string;
    data: {
      title: string;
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

  return filtered.map((e, i) => {
    const fromBody = excerpt(e.body ?? '');
    const preview =
      fromBody && fromBody !== 'Write your notes here.' ? fromBody : 'No notes yet.';

    return {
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
      preview,
    };
  });
}
