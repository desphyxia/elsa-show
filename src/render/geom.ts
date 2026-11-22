// 2D affine matrices, so we can place things exactly where a body part is
// (e.g. magic coming out of Elsa's hand) using the same transforms as the renderer.
import type { CharacterRig, Part, PartTransform, Vec2 } from '../rig/types';

/** [a, b, c, d, e, f] as in SVG matrix(a b c d e f): x' = a x + c y + e, y' = b x + d y + f */
export type Mat = [number, number, number, number, number, number];

export const I: Mat = [1, 0, 0, 1, 0, 0];
export const mul = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
export const translate = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];
export const scale = (x: number, y = x): Mat => [x, 0, 0, y, 0, 0];
export const rotate = (deg: number, cx = 0, cy = 0): Mat => {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return mul(translate(cx, cy), mul([c, s, -s, c, 0, 0], translate(-cx, -cy)));
};
export const apply = (m: Mat, [x, y]: Vec2): Vec2 => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
export const svgMatrix = (m: Mat) => `matrix(${m.map((v) => +v.toFixed(5)).join(' ')})`;

/** Same transform as rig/render.partTransform, as a matrix. */
export function partMatrix(p: Part, t: PartTransform | undefined): Mat {
  if (!t) return I;
  const [px, py] = p.pivot;
  let m = translate(t.dx ?? 0, t.dy ?? 0);
  if (t.rot) m = mul(m, rotate(t.rot, px, py));
  if ((t.sx ?? 1) !== 1 || (t.sy ?? 1) !== 1) m = mul(m, mul(translate(px, py), mul(scale(t.sx ?? 1, t.sy ?? 1), translate(-px, -py))));
  return m;
}

/** Matrix from a part's own coordinates to the character frame, including all parents. */
export function chainMatrix(rig: CharacterRig, partId: string, pose: Record<string, PartTransform>): Mat {
  const byId = new Map(rig.parts.map((p) => [p.id, p]));
  const chain: Part[] = [];
  let cur = byId.get(partId);
  while (cur) {
    chain.unshift(cur);
    cur = cur.parent ? byId.get(cur.parent) : undefined;
  }
  return chain.reduce((m, q) => mul(m, partMatrix(q, pose[q.id])), I);
}

/** Where a hand is in the rig's neutral drawing (the hand circle, or the tip of a stick arm). */
export function handPoint(rig: CharacterRig, side: 'l' | 'r'): { part: string; point: Vec2 } | null {
  for (const id of [`arm-${side}-lower`, `arm-${side}`]) {
    const p = rig.parts.find((q) => q.id === id);
    if (!p || p.kind !== 'static') continue;
    const c = p.svg.match(/<circle cx="([\d.]+)" cy="([\d.]+)"/);
    if (c) return { part: id, point: [+c[1], +c[2]] };
    const l = p.svg.match(/d="M[\d.]+ [\d.]+ L([\d.]+) ([\d.]+)/);
    if (l) return { part: id, point: [+l[1], +l[2]] };
  }
  return null;
}
