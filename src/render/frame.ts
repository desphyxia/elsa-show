// Timeline + frame -> full SVG for that frame. Pure and deterministic; used by
// the Remotion composition and by Node previews/tests.
import { BACKGROUNDS } from '../backgrounds';
import { CHARACTERS } from '../characters';
import { actionFrame, blendPose, clamp, easeInOut, idleLayer, isBlinking, lerp, talkLayer, type Pose } from '../motion';
import { mergePoses, renderCharacter } from '../rig/render';
import type { CharacterRig, Expression, RigState, Vec2 } from '../rig/types';
import type { Timeline } from '../timeline/build';

/** Stage scale: character frame units -> 1080p pixels (times the rig's sceneScale). */
export const STAGE_SCALE = 1.6;
const EXPR_BLEND = 6; // frames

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

export function characterState(tl: Timeline, rig: CharacterRig, seed: number, frame: number, speakerX: number | null, selfX: number) {
  const t = frame / tl.fps;
  let pose: Pose = mergePoses(rig.poses.idle, idleLayer(rig, t, seed));
  let lift = 0;
  let sx = 1;
  let sy = 1;
  let override: Expression | undefined;
  for (const a of tl.actions) {
    if (a.character !== rig.id || frame < a.from || frame > a.from + a.durationInFrames) continue;
    const af = actionFrame(rig, a.action, (frame - a.from) / tl.fps, a.durationInFrames / tl.fps);
    pose = mergePoses(pose, af.pose);
    lift += af.lift;
    sx *= af.sx;
    sy *= af.sy;
    override = af.expression ?? override;
  }
  // expression (brows/eyes blend, mouth switches)
  const ex = expressionAt(tl, rig.id, frame);
  const curE = rig.expressions[override ?? ex.cur];
  const prevE = rig.expressions[override ? ex.cur : ex.prev];
  const w = override ? 1 : ex.w;
  pose = mergePoses(pose, blendPose(prevE.parts, curE.parts, w));
  let look: Vec2 = [lerp(prevE.look[0], curE.look[0], w), lerp(prevE.look[1], curE.look[1], w)];
  const state: RigState = {
    lid: lerp(prevE.lid, curE.lid, w),
    eyeScale: lerp(prevE.eyeScale ?? 1, curE.eyeScale ?? 1, w),
    mouth: curE.mouth,
  };
  // talking
  const sp = tl.speech.find((s) => s.character === rig.id && frame >= s.from && frame < s.from + s.mouth.length);
  if (sp) {
    state.mouth = sp.mouth[frame - sp.from];
    pose = mergePoses(pose, talkLayer(rig, (frame - sp.from) / tl.fps));
  }
  // listeners look at the speaker (unless the expression has its own gaze)
  if (!sp && speakerX !== null && look[0] === 0 && look[1] === 0) look = [Math.sign(speakerX - selfX) * 0.7, 0.05];
  state.look = look;
  state.blink = (state.lid ?? 0) < 0.9 && isBlinking(t, seed);
  state.pose = pose;
  return { state, lift, sx, sy };
}

export function renderFrame(tl: Timeline, frame: number): string {
  const scene = [...tl.scenes].reverse().find((s) => frame >= s.from) ?? tl.scenes[0];
  const bg = BACKGROUNDS[scene.background];
  const t = frame / tl.fps;
  const groundY = bg.ground * tl.height;
  const speaking = tl.speech.find((s) => frame >= s.from && frame < s.from + s.mouth.length);
  const speakerX = speaking ? scene.cast.find((c) => c.character === speaking.character)?.x ?? null : null;
  const chars = scene.cast
    .map((c, i) => {
      const rig = CHARACTERS[c.character];
      const s = rig.sceneScale * STAGE_SCALE * (tl.height / 1080);
      const cx = c.x * tl.width;
      const { state, lift, sx, sy } = characterState(tl, rig, i + 1, frame, speakerX, c.x);
      const fx = rig.size[0] / 2;
      // place frame so its bottom-centre (feet) sits on the ground line, then squash around the feet
      const tf = `translate(${(cx - fx * s).toFixed(2)} ${(groundY - rig.ground * s + lift * s).toFixed(2)}) scale(${s.toFixed(4)}) translate(${fx} ${rig.ground}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-fx} ${-rig.ground})`;
      const shadow = `<ellipse cx="${cx.toFixed(1)}" cy="${(groundY + 2).toFixed(1)}" rx="${(rig.size[0] * 0.24 * s * (1 + lift / 300)).toFixed(1)}" ry="${(12 * s).toFixed(1)}" fill="#2B2D5C" opacity="${(0.1 * (1 + lift / 200)).toFixed(3)}"/>`;
      return shadow + `<g transform="${tf}">${renderCharacter(rig, state, `c${i}-`)}</g>`;
    })
    .join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tl.width} ${tl.height}" width="${tl.width}" height="${tl.height}">${bg.render(t, tl.width, tl.height)}${chars}</svg>`;
}
