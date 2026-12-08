// Simulated neighbourhood map (1 unit = 1 metre) and a real shortest-path router
// over its street graph. GPS itself is simulated; route calculation is genuine.
import type { NavStep, Pt } from '@/store/types';

export const MAP_W = 1000;
export const MAP_H = 800;

export type Street = { name: string; a: Pt; b: Pt };

export const STREETS: Street[] = [
  { name: 'Rue des Oliviers', a: { x: 40, y: 150 }, b: { x: 960, y: 150 } },
  { name: 'Avenue de la Paix', a: { x: 40, y: 400 }, b: { x: 960, y: 400 } },
  { name: 'Rue du Jasmin', a: { x: 40, y: 650 }, b: { x: 960, y: 650 } },
  { name: 'Rue Ibn Khaldoun', a: { x: 150, y: 40 }, b: { x: 150, y: 760 } },
  { name: 'Boulevard Ibn Sina', a: { x: 450, y: 40 }, b: { x: 450, y: 760 } },
  { name: 'Rue des Orangers', a: { x: 750, y: 40 }, b: { x: 750, y: 760 } },
];

// Map anchor for displaying simulated GPS coordinates (fictional neighbourhood).
const LAT0 = 36.7612;
const LNG0 = 3.0471;
export const toLatLng = (p: Pt) => ({
  lat: +(LAT0 - p.y / 111_000).toFixed(5),
  lng: +(LNG0 + p.x / 89_300).toFixed(5),
});
export const fmtLatLng = (p: Pt) => {
  const { lat, lng } = toLatLng(p);
  return `${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E`;
};

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

function projectOnSegment(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const q = { x: a.x + t * dx, y: a.y + t * dy };
  return { q, d: dist(p, q), t };
}

export function nearestStreetPoint(p: Pt) {
  let best = { q: p, d: Infinity, street: STREETS[0] };
  for (const s of STREETS) {
    const r = projectOnSegment(p, s.a, s.b);
    if (r.d < best.d) best = { q: r.q, d: r.d, street: s };
  }
  return best;
}

export function streetAt(a: Pt, b: Pt): string {
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  return nearestStreetPoint(mid).street.name;
}

type Graph = { nodes: Pt[]; adj: Map<number, { to: number; w: number }[]> };

const key = (p: Pt) => `${Math.round(p.x)}:${Math.round(p.y)}`;

function buildGraph(extra: Pt[]): Graph {
  // Collect points on each street: endpoints, intersections, extras projected on it.
  const nodes: Pt[] = [];
  const index = new Map<string, number>();
  const addNode = (p: Pt) => {
    const k = key(p);
    if (!index.has(k)) {
      index.set(k, nodes.length);
      nodes.push({ x: Math.round(p.x), y: Math.round(p.y) });
    }
    return index.get(k)!;
  };
  const adj = new Map<number, { to: number; w: number }[]>();
  const link = (i: number, j: number) => {
    if (i === j) return;
    const w = dist(nodes[i], nodes[j]);
    if (!adj.has(i)) adj.set(i, []);
    if (!adj.has(j)) adj.set(j, []);
    adj.get(i)!.push({ to: j, w });
    adj.get(j)!.push({ to: i, w });
  };
  for (const s of STREETS) {
    const pts: { p: Pt; t: number }[] = [
      { p: s.a, t: 0 },
      { p: s.b, t: 1 },
    ];
    for (const o of STREETS) {
      if (o === s) continue;
      const ip = intersect(s, o);
      if (ip) pts.push(ip);
    }
    for (const e of extra) {
      const r = projectOnSegment(e, s.a, s.b);
      if (r.d < 1) pts.push({ p: r.q, t: r.t });
    }
    pts.sort((u, v) => u.t - v.t);
    const ids = pts.map((u) => addNode(u.p));
    for (let i = 0; i < ids.length - 1; i++) link(ids[i], ids[i + 1]);
  }
  return { nodes, adj };
}

function intersect(s: Street, o: Street): { p: Pt; t: number } | null {
  const x1 = s.a.x, y1 = s.a.y, x2 = s.b.x, y2 = s.b.y;
  const x3 = o.a.x, y3 = o.a.y, x4 = o.b.x, y4 = o.b.y;
  const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(den) < 1e-9) return null;
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
  const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { p: { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) }, t };
}

function dijkstra(g: Graph, s: number, t: number): number[] | null {
  const d = new Array(g.nodes.length).fill(Infinity);
  const prev = new Array(g.nodes.length).fill(-1);
  const done = new Array(g.nodes.length).fill(false);
  d[s] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < d.length; i++) if (!done[i] && (u === -1 || d[i] < d[u])) u = i;
    if (u === -1 || d[u] === Infinity) break;
    if (u === t) break;
    done[u] = true;
    for (const e of g.adj.get(u) ?? []) {
      if (d[u] + e.w < d[e.to]) {
        d[e.to] = d[u] + e.w;
        prev[e.to] = u;
      }
    }
  }
  if (d[t] === Infinity) return null;
  const path: number[] = [];
  for (let v = t; v !== -1; v = prev[v]) path.unshift(v);
  return path;
}

/** Shortest walking path along streets from `from` to `to`. */
export function computeRoute(from: Pt, to: Pt): Pt[] {
  const fs = nearestStreetPoint(from).q;
  const ts = nearestStreetPoint(to).q;
  const g = buildGraph([fs, ts]);
  const si = g.nodes.findIndex((n) => key(n) === key(fs));
  const ti = g.nodes.findIndex((n) => key(n) === key(ts));
  const ids = si >= 0 && ti >= 0 ? dijkstra(g, si, ti) : null;
  const pts = ids ? ids.map((i) => g.nodes[i]) : [fs, ts];
  const out: Pt[] = [];
  if (dist(from, fs) > 2) out.push({ ...from });
  for (const p of pts) if (!out.length || dist(out[out.length - 1], p) > 0.5) out.push(p);
  if (dist(to, ts) > 2) out.push({ ...to });
  return simplify(out);
}

function simplify(pts: Pt[]): Pt[] {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = out[out.length - 1], b = pts[i], c = pts[i + 1];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(cross) > 1) out.push(b);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export const pathLength = (p: Pt[]) => p.reduce((s, q, i) => (i ? s + dist(p[i - 1], q) : 0), 0);

export function pointAt(path: Pt[], m: number): Pt {
  let left = m;
  for (let i = 1; i < path.length; i++) {
    const L = dist(path[i - 1], path[i]);
    if (left <= L) {
      const t = L ? left / L : 0;
      return { x: path[i - 1].x + t * (path[i].x - path[i - 1].x), y: path[i - 1].y + t * (path[i].y - path[i - 1].y) };
    }
    left -= L;
  }
  return path[path.length - 1];
}

export function headingAt(path: Pt[], m: number): number {
  let left = m;
  for (let i = 1; i < path.length; i++) {
    const L = dist(path[i - 1], path[i]);
    if (left <= L || i === path.length - 1) {
      return Math.atan2(path[i].y - path[i - 1].y, path[i].x - path[i - 1].x);
    }
    left -= L;
  }
  return 0;
}

/** Turn-by-turn steps from geometry: turn direction from the cross product at each vertex. */
export function buildSteps(path: Pt[], destName: string): NavStep[] {
  const steps: NavStep[] = [];
  if (path.length < 2) return [{ at: 0, text: `You are at ${destName}.`, kind: 'arrive', street: '' }];
  const firstStreet = streetAt(path[0], path[1]);
  steps.push({ at: 0, text: `Walk along ${firstStreet}.`, kind: 'start', street: firstStreet });
  let acc = 0;
  for (let i = 1; i < path.length - 1; i++) {
    acc += dist(path[i - 1], path[i]);
    const a = path[i - 1], b = path[i], c = path[i + 1];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    const dot = (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y);
    const street = streetAt(b, c);
    if (dot < 0 && Math.abs(cross) < 1) {
      steps.push({ at: acc, text: `Turn around and walk back along ${street}.`, kind: 'uturn', street });
    } else if (cross > 0) {
      // screen coords: y grows downward, so positive cross = right turn
      steps.push({ at: acc, text: `Turn right onto ${street}.`, kind: 'right', street });
    } else if (cross < 0) {
      steps.push({ at: acc, text: `Turn left onto ${street}.`, kind: 'left', street });
    }
  }
  const total = pathLength(path);
  steps.push({ at: total, text: `You have arrived at ${destName}.`, kind: 'arrive', street: '' });
  return steps;
}

export const walkMinutes = (m: number) => Math.max(1, Math.round(m / 75)); // ~4.5 km/h
export const fmtDistance = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`);
