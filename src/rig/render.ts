// Pure string renderer: rig + state -> SVG markup. No DOM, deterministic,
// usable from Node (sheets, tests) and from Remotion (inline SVG).
import { renderEye, renderMouth } from './face';
import type { CharacterRig, Expression, Part, PartTransform, RigState } from './types';

const n = (v: number) => Math.round(v * 1000) / 1000;

export function partTransform(p: Part, t: PartTransform | undefined): string {
  if (!t) return '';
  const [px, py] = p.pivot;
  const out: string[] = [];
  if (t.dx || t.dy) out.push(`translate(${n(t.dx ?? 0)} ${n(t.dy ?? 0)})`);
  if (t.rot) out.push(`rotate(${n(t.rot)} ${px} ${py})`);
  if ((t.sx ?? 1) !== 1 || (t.sy ?? 1) !== 1)
    out.push(`translate(${px} ${py}) scale(${n(t.sx ?? 1)} ${n(t.sy ?? 1)}) translate(${-px} ${-py})`);
  return out.join(' ');
}

/** Merge pose layers; later layers add rotation/offsets and multiply scale. */
export function mergePoses(...layers: (Record<string, PartTransform> | undefined)[]): Record<string, PartTransform> {
  const out: Record<string, PartTransform> = {};
  for (const layer of layers) {
    if (!layer) continue;
    for (const [id, t] of Object.entries(layer)) {
      const a = out[id] ?? {};
      out[id] = {
        rot: (a.rot ?? 0) + (t.rot ?? 0),
        dx: (a.dx ?? 0) + (t.dx ?? 0),
        dy: (a.dy ?? 0) + (t.dy ?? 0),
        sx: (a.sx ?? 1) * (t.sx ?? 1),
        sy: (a.sy ?? 1) * (t.sy ?? 1),
      };
    }
  }
  return out;
}

/** State for an expression (merged on top of a body pose). */
export function expressionState(rig: CharacterRig, expr: Expression, pose: string = 'idle'): RigState {
  const e = rig.expressions[expr];
  return {
    pose: mergePoses(rig.poses[pose], e.parts),
    mouth: e.mouth,
    eyeShape: e.eyes,
    lid: e.lid,
    look: e.look,
    eyeScale: e.eyeScale ?? 1,
  };
}

function chain(rig: CharacterRig, p: Part): Part[] {
  const byId = new Map(rig.parts.map((q) => [q.id, q]));
  const out: Part[] = [];
  let cur: Part | undefined = p;
  while (cur) {
    out.unshift(cur);
    cur = cur.parent ? byId.get(cur.parent) : undefined;
    if (out.length > 32) throw new Error(`parent cycle at ${p.id}`);
  }
  return out;
}

export function renderPartContent(rig: CharacterRig, p: Part, state: RigState, idPrefix: string): string {
  if (p.kind === 'static') {
    // `{{p}}` in authored markup is replaced so ids stay unique per instance
    const svg = p.svg.split('{{p}}').join(`${idPrefix}${rig.id}-`);
    if (!p.clip) return svg;
    const cid = `${idPrefix}${rig.id}-${p.id}-clip`;
    return `<defs><clipPath id="${cid}">${p.clip}</clipPath></defs><g clip-path="url(#${cid})">${svg}</g>`;
  }
  if (p.kind === 'eye') {
    return renderEye(
      p.spec,
      {
        closed: !!state.blink || state.eyeShape === 'closed',
        happy: state.eyeShape === 'happy',
        lid: state.lid ?? 0,
        look: state.look ?? [0, 0],
        scale: state.eyeScale ?? 1,
        cross: state.cross ?? 0,
      },
      rig.outline,
      `${idPrefix}${rig.id}-${p.id}-clip`
    );
  }
  return renderMouth(p.spec, state.mouth ?? 'rest', rig.outline);
}

/** Render the whole character as a <g>, in its own frame coordinates. */
export function renderCharacter(rig: CharacterRig, state: RigState = {}, idPrefix = ''): string {
  const pose = state.pose ?? rig.poses.idle ?? {};
  const hidden = new Set(state.hidden ?? []);
  const body = rig.parts
    .filter((p) => !hidden.has(p.id))
    .map((p) => {
      const tf = chain(rig, p)
        .map((q) => partTransform(q, pose[q.id]))
        .filter(Boolean)
        .join(' ');
      const inner = renderPartContent(rig, p, state, idPrefix);
      return `<g data-part="${p.id}"${tf ? ` transform="${tf}"` : ''}>${inner}</g>`;
    })
    .join('\n');
  const o = rig.outline;
  return `<g data-character="${rig.id}" stroke="${o.color}" stroke-width="${o.width}" stroke-linejoin="round" stroke-linecap="round">\n${body}\n</g>`;
}

export function svgDoc(inner: string, w: number, h: number, viewBox?: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox ?? `0 0 ${w} ${h}`}" width="${w}" height="${h}">${inner}</svg>`;
}
