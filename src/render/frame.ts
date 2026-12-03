// Timeline + frame -> full SVG for that frame. Pure and deterministic; used by
// the Remotion composition and by Node previews/tests.
import { BACKGROUNDS, depthAt, groundAt, layerTransform, renderLayers } from '../backgrounds';
import { PROPS } from '../props';
import type { PropState } from '../timeline/build';
import { flake } from '../fx/render';
import { CHARACTERS } from '../characters';
import { blendPose, bump, clamp, easeInOut, CAST_UP, isBlinking, lerp, talkLayer, type Pose } from '../motion';
import { mergePoses, renderCharacter } from '../rig/render';
import type { CharacterRig, Expression, RigState, Vec2 } from '../rig/types';
import type { Timeline } from '../timeline/build';
import { SPELL_POSE, type FxEvent } from '../fx';
import { renderFx } from '../fx/render';
import { rand } from '../motion/core';
import { cameraAt, cameraTransform } from './camera';
import { apply, chainMatrix, handPoint, mul, rotate, scale, svgMatrix, translate, type Mat } from './geom';
import { bodyAt, bodyTurn, motionTracks, presenceAt, sceneAt, seedFor, stageScale } from './motion-cache';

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
  // a scene's opening expression is there from its first frame (no blend in from the last scene)
  if (from === sceneAt(tl, frame).from) return { prev: cur, cur, w: 1 };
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
  if (!sp && other && ex.cur !== 'sover') {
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
  state.cross = ov.cross;

  // turning: features slide toward where the character faces
  const mirror = rig.motion.mirrorWhenFacingRight && tr.heading[frame] > 0;
  let turn = ov.turn ?? bodyTurn(tr.turn[frame], ov);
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
  return { state, body, mirror, x: tr.x[frame], z: tr.z[frame] };
}

export function renderFrame(tl: Timeline, frame: number): string {
  const scene = sceneAt(tl, frame);
  const bg = BACKGROUNDS[scene.background];
  const t = frame / tl.fps;
  const groundY = bg.ground * tl.height;
  const tracks = motionTracks(tl);
  const W = tl.width;
  const H = tl.height;
  const fxList = tl.fx.filter((e) => e.from >= scene.from && e.from < scene.from + scene.durationInFrames);
  const cam = cameraAt(tl, fxList, frame, groundY);
  // things further into the room move with the parallax of the back wall
  const shift = (z: number) => (cam.cx - W / 2) * (1 - depthAt(bg, z).parallax);
  // everything in the world is drawn back to front: by depth, then (at the same depth) props behind,
  // characters in cast order, then props in front and things held
  const items: { z: number; band: number; order: number; svg: string }[] = [];
  const placed = new Map<string, { M: Mat; pose: RigState['pose']; z: number }>();
  scene.cast.forEach((c, i) => {
      const rig = CHARACTERS[c.character];
      const pres = presenceAt(tl, rig.id, frame);
      if (!pres.visible) return;
      const { state, body, mirror, x, z } = characterFrame(tl, rig, frame);
      if (Number.isNaN(x)) return;
      const dz = depthAt(bg, z);
      const s = stageScale(rig, tl) * dz.scale;
      const cx = x * tl.width + shift(z);
      const groundY = (bg.ground + dz.dy) * H;
      const yOff = tracks.get(rig.id)?.yOff[frame] ?? 0;
      const fx = rig.size[0] / 2;
      const [px, py] = body.pivot ?? [fx, rig.ground];
      // place the frame so the feet sit on the ground (or on the ice); mirror; then lift/rotate/squash around the pivot
      let M = mul(translate(cx - fx * s, groundY + yOff - rig.ground * s + body.lift * s), scale(s));
      if (mirror) M = mul(M, mul(translate(fx, 0), mul(scale(-1, 1), translate(-fx, 0))));
      const pop = pres.pop;
      M = mul(M, mul(translate(px, py), mul(rotate(body.rot), mul(scale(body.sx * pop, body.sy * pop), translate(-px, -py)))));
      placed.set(rig.id, { M, pose: state.pose, z });
      const lift = Math.min(0, body.lift);
      const shadowW = rig.size[0] * 0.24 * s * (1 + lift / 300) * pop;
      const shadow = `<ellipse cx="${cx.toFixed(1)}" cy="${(groundY + yOff + 2).toFixed(1)}" rx="${shadowW.toFixed(1)}" ry="${(12 * s * pop).toFixed(1)}" fill="#2B2D5C" opacity="${(0.1 * (1 + lift / 200)).toFixed(3)}"/>`;
      const particles = body.particles.length
        ? `<g fill="#FFFFFF" stroke="#B9D3EA" stroke-width="2">${body.particles.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.r.toFixed(1)}"/>`).join('')}</g>`
        : '';
      items.push({ z, band: 1, order: i, svg: shadow + `<g transform="${svgMatrix(M)}">${renderCharacter(rig, state, `c${i}-`)}${particles}</g>` });
    });
  // magic comes out of the caster's hands (both hands for two-handed spells)
  const hand = (e: FxEvent): [number, number] | null => {
    const p = placed.get(e.caster);
    if (!p) return null;
    const rig = CHARACTERS[e.caster];
    const up = SPELL_POSE[e.kind] === 'castUp';
    const both = up || SPELL_POSE[e.kind] === 'shapeSnow' || SPELL_POSE[e.kind] === 'shakeGlobe';
    const sides: ('l' | 'r')[] = both ? ['l', 'r'] : [e.dir < 0 ? 'l' : 'r'];
    // castUp: always where the raised hands are, so the flakes in the air don't follow the arms down again
    const pose = up ? { ...(p.pose ?? {}), ...CAST_UP(rig) } : (p.pose ?? {});
    const pts = sides
      .map((sd) => handPoint(rig, sd))
      .filter((h): h is NonNullable<typeof h> => !!h)
      .map((h) => apply(mul(p.M, chainMatrix(rig, h.part, pose)), h.point));
    if (!pts.length) return null;
    return [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length];
  };
  const magic = renderFx(fxList, frame, { W, H, groundY, fps: tl.fps, hand, light: bg.magicLight ?? 0.7 });
  // props: on the ground (behind or in front of the characters) or held by a body part
  const sceneIndex = tl.scenes.indexOf(scene);
  for (const pr of tl.props) {
    if (pr.scene !== sceneIndex) continue;
    const st = propStateAt(pr.events, frame);
    if (!st || !st.visible) continue;
    let M: Mat;
    let z = st.z ?? 0;
    if (st.attach) {
      const holder = placed.get(st.attach.character);
      if (!holder) continue;
      const rig = CHARACTERS[st.attach.character];
      z = holder.z;
      M = mul(mul(holder.M, chainMatrix(rig, st.attach.part, holder.pose ?? {})), mul(translate(st.attach.at[0], st.attach.at[1]), mul(rotate(st.attach.rot ?? st.rot), scale(st.scale))));
    } else if (st.follow) {
      // riding along with a character on the ground, tilted with the terrain under it
      const tr = tracks.get(st.follow.character);
      const fx = tr?.x[frame];
      if (fx === undefined || Number.isNaN(fx)) continue;
      z = tr!.z[frame];
      const dz = depthAt(bg, z);
      const px = fx + st.follow.dx;
      const k = 1.28 * (H / 1080) * st.scale * dz.scale;
      const slope = st.follow.tilt ? (Math.atan2((groundAt(bg, px + 0.02) - groundAt(bg, px - 0.02)) * H, 0.04 * W) * 180) / Math.PI : 0;
      M = mul(translate(px * W + shift(z), (groundAt(bg, px) + dz.dy) * H - st.y * H * dz.scale), mul(rotate(st.rot + slope), scale(k)));
    } else {
      const dz = depthAt(bg, z);
      const k = 1.28 * (H / 1080) * st.scale * dz.scale;
      M = mul(translate(st.x * W + shift(z), (groundAt(bg, st.x) + dz.dy) * H - st.y * H * dz.scale), mul(rotate(st.rot), scale(k)));
    }
    const g = `<g transform="${svgMatrix(M)}">${PROPS[pr.prop].svg}</g>`;
    items.push({ z, band: st.attach || st.layer === 'front' ? 2 : 0, order: items.length, svg: g });
  }
  // furniture among the characters (a bed's quilt over whoever lies in it); drawn just after characters at its depth
  for (const o of bg.objects ?? []) {
    const tf = `translate(${(cam.cx - W / 2).toFixed(1)} ${(cam.cy - H / 2).toFixed(1)}) ${layerTransform(o.depth, W, H, cam)}`;
    items.push({ z: o.z, band: 1.5, order: items.length, svg: `<g transform="${tf}">${o.draw(t)}</g>` });
  }
  items.sort((a, b) => b.z - a.z || a.band - b.band || a.order - b.order);
  const worldItems = items.map((it) => it.svg).join('\n');
  const defs =
    `<defs><filter id="fxglow" filterUnits="userSpaceOnUse" x="-400" y="-400" width="${W + 800}" height="${H + 800}">` +
    `<feGaussianBlur in="SourceGraphic" stdDeviation="${(6 * H) / 1080}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `<filter id="bokeh" filterUnits="userSpaceOnUse" x="-400" y="-400" width="${W + 800}" height="${H + 800}"><feGaussianBlur stdDeviation="${(9 * H) / 1080}"/></filter></defs>`;
  const world =
    `<g transform="${cameraTransform(cam, W, H)}">${magic.back}${worldItems}${magic.cover}` +
    (magic.front ? `<g filter="url(#fxglow)">${magic.front}</g>` : '') +
    `${magic.light}</g>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${defs}` +
    renderLayers(bg, t, W, H, cam, 'back') +
    world +
    renderLayers(bg, t, W, H, cam, 'front') +
    screenOverlay(magic.glow, cam, t, W, H) +
    transitionOverlay(tl, frame, W, H) +
    `</svg>`
  );
}

/**
 * Screen-space atmosphere while magic is strong: the edges dim a little toward a deep
 * blue so the magic shines, and big soft-focus snowflakes drift past in front of the lens.
 */
function screenOverlay(glow: ReturnType<typeof renderFx>['glow'], cam: ReturnType<typeof cameraAt>, t: number, W: number, H: number): string {
  if (!glow || glow.m < 0.01) return '';
  const m = glow.m;
  const sx = (glow.x - cam.cx) * cam.zoom + W / 2;
  const sy = (glow.y - cam.cy) * cam.zoom + H / 2;
  const edge = glow.worried ? '#4A5068' : '#1A2350';
  let out =
    `<defs><radialGradient id="vig" gradientUnits="userSpaceOnUse" cx="${sx.toFixed(0)}" cy="${sy.toFixed(0)}" r="${(0.95 * W).toFixed(0)}">` +
    `<stop offset="0.25" stop-color="${edge}" stop-opacity="0"/><stop offset="1" stop-color="${edge}" stop-opacity="${glow.worried ? 0.35 : 0.5}"/></radialGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="url(#vig)" opacity="${m.toFixed(3)}"/>`;
  if (!glow.worried) {
    let bokeh = '';
    for (let i = 0; i < 8; i++) {
      const speed = (40 + 50 * rand(91, i)) * (H / 1080);
      const x = ((rand(92, i) * (W + 600) + t * speed) % (W + 600)) - 300;
      const y = rand(93, i) * H + 30 * Math.sin(t * 0.5 + i);
      const r = (50 + 80 * rand(94, i)) * (H / 1080);
      bokeh += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(0)}" fill="#FFFFFF"/>`;
    }
    out += `<g filter="url(#bokeh)" opacity="${(0.28 * m).toFixed(3)}">${bokeh}</g>`;
  }
  return out;
}

/** A prop's state at a frame, gliding between states when the script asks for a tween. */
export function propStateAt(events: PropState[], frame: number): PropState | null {
  let i = -1;
  for (let k = 0; k < events.length; k++) if (events[k].from <= frame) i = k;
  if (i < 0) return null;
  const cur = events[i];
  const prev = events[i - 1];
  if (!prev || !cur.tween || frame >= cur.from + cur.tween || cur.attach || prev.attach) return cur;
  const u = easeInOut((frame - cur.from) / cur.tween);
  return { ...cur, x: lerp(prev.x, cur.x, u), z: lerp(prev.z ?? 0, cur.z ?? 0, u), y: lerp(prev.y, cur.y, u), scale: lerp(prev.scale, cur.scale, u), rot: lerp(prev.rot, cur.rot, u) };
}

/**
 * Soft scene transitions: a snowflake grows from the middle, covers the picture,
 * and opens up again on the next place (or a gentle fade through snow-white).
 */
function transitionOverlay(tl: Timeline, frame: number, W: number, H: number): string {
  const T = Math.round(0.45 * tl.fps);
  for (let i = 1; i < tl.scenes.length; i++) {
    const sc = tl.scenes[i];
    const d = frame - sc.from;
    if (sc.transition === 'cut' || d < -T || d >= T) continue;
    const p = (d + T) / (2 * T);
    const c = Math.sin(Math.PI * p);
    if (sc.transition === 'fade') return `<rect width="${W}" height="${H}" fill="#F4FBFF" opacity="${c.toFixed(3)}"/>`;
    const R = c * 0.62 * Math.hypot(W, H);
    return (
      `<circle cx="${W / 2}" cy="${H / 2}" r="${(R * 0.86).toFixed(1)}" fill="#F4FBFF"/>` +
      flake(W / 2, H / 2, R, p * 120, 1, '#FFFFFF', '#9BD9F7')
    );
  }
  return '';
}
