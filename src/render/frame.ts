// Timeline + frame -> full SVG for that frame. Pure and deterministic; used by
// the Remotion composition and by Node previews/tests.
import { BACKGROUNDS } from '../backgrounds';
import { CHARACTERS } from '../characters';
import { blendPose, bump, clamp, easeInOut, isBlinking, lerp, talkLayer, type Pose } from '../motion';
import { mergePoses, renderCharacter } from '../rig/render';
import type { CharacterRig, Expression, RigState, Vec2 } from '../rig/types';
import type { Timeline } from '../timeline/build';
import { bodyAt, motionTracks, sceneAt, seedFor, stageScale } from './motion-cache';

export { STAGE_SCALE } from './motion-cache';
const EXPR_BLEND = 4; // frames

function expressionAt(tl: Timeline, character: string, frame: number): { prev: Expression; cur: Expression; w: number } {
  let prev: Expression = 'neutral';
  let cur: Expression = 'neutral';
  let from = -999;
  for (const e of tl.expressions) {
    if (e.character !== character || e.from > frame) continue;
    if (e.from >= from) {
      prev = cur;
      cur = e.expression;
      from = e.from;
    }
  }
  return { prev, cur, w: easeInOut(clamp((frame - from) / EXPR_BLEND)) };
}

function hiddenParts(tl: Timeline, id: string, frame: number): string[] {
  const vis = new Map<string, boolean>();
  for (const p of tl.parts) if (p.character === id && p.from <= frame) vis.set(p.part, p.visible);
  return [...vis].filter(([, v]) => !v).map(([k]) => k);
}

export function characterFrame(tl: Timeline, rig: CharacterRig, frame: number) {
  const seed = seedFor(tl, rig.id);
  const tr = motionTracks(tl).get(rig.id)!;
  const t = frame / tl.fps;
  const body = bodyAt(tl, rig, seed, frame);
  let pose: Pose = body.pose;
  const ov = body.overrides;

  // expression (brows/eyes blend, mouth switches); actions may override
  const ex = expressionAt(tl, rig.id, frame);
  const curE = rig.expressions[ov.expression ?? ex.cur];
  const prevE = rig.expressions[ov.expression ? ex.cur : ex.prev];
  const w = ov.expression ? 1 : ex.w;
  pose = mergePoses(pose, blendPose(prevE.parts, curE.parts, w));
  let look: Vec2 = [lerp(prevE.look[0], curE.look[0], w), lerp(prevE.look[1], curE.look[1], w)];
  const state: RigState = {
    lid: ov.lid ?? lerp(prevE.lid, curE.lid, w),
    eyeScale: lerp(prevE.eyeScale ?? 1, curE.eyeScale ?? 1, w),
    mouth: ov.mouth ?? curE.mouth,
    eyeShape: ov.eyes ?? (w > 0.5 ? curE.eyes : prevE.eyes),
  };

  // talking: lip sync + nods on stressed words
  const sp = tl.speech.find((s) => s.character === rig.id && frame >= s.from && frame < s.from + s.mouth.length);
  if (sp) {
    state.mouth = sp.mouth[frame - sp.from];
    pose = mergePoses(pose, talkLayer(rig, frame - sp.from, sp.accents, tl.fps));
  }
  // listening: look at the speaker and nod along now and then
  const other = tl.speech.find((s) => s.character !== rig.id && frame >= s.from && frame < s.from + s.mouth.length);
  if (!sp && other) {
    let n = 0;
    other.accents.forEach((a, i) => {
      if ((i + seed) % 2 === 0) n += bump((frame - other.from - a) / tl.fps - 0.12, 0.3);
    });
    pose = mergePoses(pose, { [rig.motion.head]: { rot: 2.5 * n, dy: 1 * n } });
    const ox = tr.x[frame];
    const sx = motionTracks(tl).get(other.character)?.x[frame];
    if (look[0] === 0 && look[1] === 0 && sx !== undefined && !Number.isNaN(sx)) look = [Math.sign(sx - ox) * 0.7, 0.05];
  }
  if (body.moveDir && look[0] === 0) look = [body.moveDir * 0.6, 0];
  state.look = ov.look ?? look;

  // turning: features slide toward where the character faces
  const mirror = rig.motion.mirrorWhenFacingRight && tr.heading[frame] > 0;
  let turn = ov.turn ?? tr.turn[frame];
  if (mirror) turn = -turn;
  const turnPose: Pose = {};
  for (const [part, k] of Object.entries(rig.motion.turn)) turnPose[part] = { dx: turn * k };
  pose = mergePoses(pose, turnPose);

  // follow-through springs
  const springs: Pose = {};
  for (const s of tr.springs) springs[s.part] = { rot: (springs[s.part]?.rot ?? 0) + s.rot[frame] };
  pose = mergePoses(pose, springs);

  state.blink = state.eyeShape === undefined && (state.lid ?? 0) < 0.9 && isBlinking(t, seed);
  state.pose = pose;
  state.hidden = hiddenParts(tl, rig.id, frame);
  return { state, body, mirror, x: tr.x[frame] };
}

export function renderFrame(tl: Timeline, frame: number): string {
  const scene = sceneAt(tl, frame);
  const bg = BACKGROUNDS[scene.background];
  const t = frame / tl.fps;
  const groundY = bg.ground * tl.height;
  const chars = scene.cast
    .map((c, i) => {
      const rig = CHARACTERS[c.character];
      const { state, body, mirror, x } = characterFrame(tl, rig, frame);
      if (Number.isNaN(x)) return '';
      const s = stageScale(rig, tl);
      const cx = x * tl.width;
      const fx = rig.size[0] / 2;
      const [px, py] = body.pivot ?? [fx, rig.ground];
      // place the frame so the feet sit on the ground line; mirror; then lift/rotate/squash around the pivot
      const tf =
        `translate(${(cx - fx * s).toFixed(2)} ${(groundY - rig.ground * s + body.lift * s).toFixed(2)}) scale(${s.toFixed(4)})` +
        (mirror ? ` translate(${fx} 0) scale(-1 1) translate(${-fx} 0)` : '') +
        ` translate(${px} ${py}) rotate(${body.rot.toFixed(3)}) scale(${body.sx.toFixed(4)} ${body.sy.toFixed(4)}) translate(${-px} ${-py})`;
      const shadowW = rig.size[0] * 0.24 * s * (1 + Math.min(0, body.lift) / 300);
      const shadow = `<ellipse cx="${cx.toFixed(1)}" cy="${(groundY + 2).toFixed(1)}" rx="${shadowW.toFixed(1)}" ry="${(12 * s).toFixed(1)}" fill="#2B2D5C" opacity="${(0.1 * (1 + Math.min(0, body.lift) / 200)).toFixed(3)}"/>`;
      const particles = body.particles.length
        ? `<g fill="#FFFFFF" stroke="#B9D3EA" stroke-width="2">${body.particles.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.r.toFixed(1)}"/>`).join('')}</g>`
        : '';
      return shadow + `<g transform="${tf}">${renderCharacter(rig, state, `c${i}-`)}${particles}</g>`;
    })
    .join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tl.width} ${tl.height}" width="${tl.width}" height="${tl.height}">${bg.render(t, tl.width, tl.height)}${chars}</svg>`;
}
