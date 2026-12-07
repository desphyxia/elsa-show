// Drawing the magic. Structures (bridge, slide, frost, snowball) go behind the
// characters; flying snowflakes and sparkles go in front. Everything is a pure
// function of time, so frames can be rendered in any order.
import { clamp, easeInOut, lerp, rand } from '../motion/core';
import { PERSISTS, SNOWBALL_R, surfaceY, wobbleBall, type FxEvent } from './index';

export interface FxEnv {
  W: number;
  H: number;
  groundY: number;
  fps: number;
  /** How strongly magic light shows in this place (1 = night). */
  light: number;
  /** Stage position of the caster's hand(s) at this frame, if known. */
  hand: (fx: FxEvent) => [number, number] | null;
}

const NAVY = '#2B2D5C';
const ICE = '#CFEFFC';
const ICE_MID = '#9BD9F7';
const ICE_DEEP = '#5FA8D6';
const PINK = '#FF9FB3';
const n = (v: number) => +v.toFixed(1);
const easeOut = (u: number) => 1 - (1 - u) ** 3;
const easeOutBack = (u: number) => {
  const c = 1.7;
  return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2;
};
/** Fade in over `a` s, out over the last `b` s of a life. */
const fade = (age: number, life: number, a: number, b: number) => clamp(Math.min(age / a, (life - age) / b));

/** A six-armed snowflake (double stroke: blue outline, white core). */
export function flake(x: number, y: number, r: number, rot: number, o = 1, core = '#FFFFFF', edge = ICE_DEEP): string {
  if (o <= 0.01 || r <= 0.5) return '';
  const arms = [0, 60, 120].map((a) => `M0 ${-r}V${r}`).join('');
  const twig = `M${-r * 0.35} ${-r * 0.75}L0 ${-r * 0.5}L${r * 0.35} ${-r * 0.75}M${-r * 0.35} ${r * 0.75}L0 ${r * 0.5}L${r * 0.35} ${r * 0.75}`;
  const g = (sw: number, c: string) =>
    [0, 60, 120].map((a) => `<path transform="rotate(${a})" d="M0 ${-r}V${r}${twig}" stroke="${c}" stroke-width="${sw}"/>`).join('');
  void arms;
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)})" opacity="${o.toFixed(2)}" fill="none" stroke-linecap="round" stroke-linejoin="round">${g(Math.max(2.5, r * 0.32), edge)}${g(Math.max(1.2, r * 0.14), core)}</g>`;
}

/** A soft four-pointed sparkle. */
export function sparkle(x: number, y: number, r: number, o = 1, color = '#FFFFFF'): string {
  if (o <= 0.01 || r <= 0.3) return '';
  const k = r * 0.28;
  return `<path transform="translate(${n(x)} ${n(y)})" d="M0 ${-r}Q${k} ${-k} ${r} 0Q${k} ${k} 0 ${r}Q${-k} ${k} ${-r} 0Q${-k} ${-k} 0 ${-r}Z" fill="${color}" stroke="${NAVY}" stroke-width="${Math.max(1, r * 0.12).toFixed(1)}" opacity="${o.toFixed(2)}"/>`;
}

const sparkleColor = (i: number) => (i % 3 === 0 ? PINK : i % 3 === 1 ? '#FFFFFF' : ICE_MID);

export interface Layers {
  /** Behind the characters: ice structures, frost on the ground. */
  back: string;
  /** In front of the characters: flying snow, sparkles, ribbons (gets a glow filter). */
  front: string;
  /** Solid things in front of the characters, without glow (the snowdrift someone lands in). */
  cover: string;
  /** Light the magic throws on the scene (screen-blended, world space). */
  light: string;
  /** Strongest magic light this frame: drives the vignette and foreground snow. */
  glow: { x: number; y: number; m: number; worried: boolean } | null;
}

export function renderFx(list: FxEvent[], frame: number, env: FxEnv): Layers {
  const out: Layers = { back: '', front: '', cover: '', light: '', glow: null };
  for (const fx of list) {
    if (frame < fx.from || frame > fx.until) continue;
    const t = (frame - fx.from) / env.fps;
    const dur = fx.durationInFrames / env.fps;
    const r: { back: string; front: string; cover?: string } = !PERSISTS[fx.kind] && t > dur + 2 ? { back: '', front: '' } : DRAW[fx.kind](fx, t, dur, env);
    const m = intensity(fx, t, dur) * env.light;
    const src = lightSource(fx, t, dur, env);
    out.back += footFrost(fx, t, dur, env) + r.back;
    out.front += gather(fx, t, dur, env) + orbit(fx, t, dur, env, intensity(fx, t, dur)) + r.front + linger(fx, t, dur, env);
    out.cover += r.cover ?? '';
    if (m > 0.01) {
      out.light += castLight(fx, t, src, m, env);
      if (!out.glow || m > out.glow.m) out.glow = { x: src[0], y: src[1], m, worried: fx.mood === 'worried' };
    }
  }
  return out;
}

type Draw = (fx: FxEvent, t: number, dur: number, env: FxEnv) => { back: string; front: string; cover?: string };

/** How strongly the magic fills the scene: rises as the spell starts, holds, fades after. */
export function intensity(fx: FxEvent, t: number, dur: number): number {
  if (t < 0) return 0;
  const k = { snowflakes: 0.6, frostWriting: 0.7, frostStar: 0.5, frostBreath: 0.5, globeSnow: 0.25 }[fx.kind as string] ?? 1;
  return k * clamp(Math.min(t / 0.5, (dur * 0.9 + 0.8 - t) / 1.2));
}

/** Where the light comes from: the hands while casting, moving to where the magic lands. */
function lightSource(fx: FxEvent, t: number, dur: number, env: FxEnv): [number, number] {
  const h = origin(fx, env);
  const tg = target(fx, t, dur, env);
  const w = easeInOut(clamp((t - dur * 0.3) / (dur * 0.5)));
  return [lerp(h[0], tg[0], w), lerp(h[1], tg[1], w)];
}

/** Where each spell's magic lands. */
function target(fx: FxEvent, t: number, dur: number, env: FxEnv): [number, number] {
  const k = env.H / 1080;
  const W = env.W;
  switch (fx.kind) {
    case 'iceBridge': {
      const x = lerp(fx.x0, fx.x1, clamp(t / (dur * 0.8))) * W;
      return [x, (surfaceY(fx, x, W, env.H, env.groundY) ?? env.groundY) - 30 * k];
    }
    case 'iceSlide': {
      const x = lerp(fx.x0, fx.x1, easeInOut(clamp(t / (dur * 0.85)))) * W;
      return [x, (surfaceY(fx, x, W, env.H, env.groundY) ?? env.groundY) - 30 * k];
    }
    case 'snowCreature':
      return [fx.x1 * W, env.groundY - 70 * k];
    case 'nightLight':
    case 'frostWriting':
    case 'frostStar':
    case 'iceStar':
    case 'frostBreath':
      return [fx.x1 * W, fx.y * env.H];
    case 'globeSnow':
      return globeCentre(fx, env);
    case 'frostWave':
      return [fx.cx * W, env.groundY];
    default:
      return [fx.cx * W + fx.dir * 220 * k, env.groundY - 0.32 * env.H];
  }
}

/** Light on the scene: a soft bloom and slowly turning rays from the source (screen blend). */
function castLight(fx: FxEvent, t: number, src: [number, number], m: number, env: FxEnv): string {
  const k = env.H / 1080;
  const id = `lt${fx.from}`;
  const worried = fx.mood === 'worried';
  const R = (worried ? 260 : 520) * k;
  let out =
    `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${n(src[0])}" cy="${n(src[1])}" r="${n(R)}">` +
    `<stop offset="0" stop-color="#FFFFFF" stop-opacity="${worried ? 0.35 : 0.75}"/><stop offset="0.35" stop-color="${ICE_MID}" stop-opacity="0.35"/><stop offset="1" stop-color="${ICE_MID}" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="${n(src[0])}" cy="${n(src[1])}" r="${n(R)}" fill="url(#${id})" opacity="${(0.8 * m).toFixed(3)}" style="mix-blend-mode:screen"/>`;
  // in daylight, a cool blue tint around the magic reads better than white light
  if (env.light < 0.9)
    out += `<circle cx="${n(src[0])}" cy="${n(src[1])}" r="${n(R * 0.8)}" fill="${ICE_MID}" opacity="${(0.12 * m).toFixed(3)}" style="mix-blend-mode:multiply"/>`;
  if (!worried) {
    // soft light rays, turning slowly
    const L = 0.75 * env.H;
    let rays = '';
    for (let i = 0; i < 12; i++) {
      const a = ((i / 12) * 360 + t * 8) * (Math.PI / 180);
      const spread = (0.05 + 0.03 * Math.sin(i * 1.7)) as number;
      const x1 = src[0] + L * Math.cos(a - spread);
      const y1 = src[1] + L * Math.sin(a - spread);
      const x2 = src[0] + L * Math.cos(a + spread);
      const y2 = src[1] + L * Math.sin(a + spread);
      rays += `<path d="M${n(src[0])} ${n(src[1])}L${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}Z"/>`;
    }
    out +=
      `<defs><radialGradient id="${id}r" gradientUnits="userSpaceOnUse" cx="${n(src[0])}" cy="${n(src[1])}" r="${n(L)}"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.55"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient></defs>` +
      `<g fill="url(#${id}r)" opacity="${(0.55 * m).toFixed(3)}" style="mix-blend-mode:screen">${rays}</g>`;
  }
  return out;
}

/** Snow from all over the scene is drawn in toward the hands as the magic gathers. */
function gather(fx: FxEvent, t: number, dur: number, env: FxEnv): string {
  if (fx.mood === 'worried' || fx.kind === 'snowflakes') return '';
  const k = env.H / 1080;
  const h = origin(fx, env);
  const win = Math.min(1.4, dur * 0.5);
  if (t > win + 0.3) return '';
  let out = '';
  for (let i = 0; i < 40; i++) {
    const start = rand(fx.from + 20, i) * win * 0.6;
    const u = clamp((t - start) / (win * 0.6));
    if (u <= 0 || u >= 1) continue;
    const sx = rand(fx.from + 21, i) * env.W;
    const sy = rand(fx.from + 22, i) * env.groundY * 0.9;
    const e = easeInOut(u);
    const sw = (1 - e) * 60 * k * Math.sin(u * 7 + i);
    const x = lerp(sx, h[0], e) + sw;
    const y = lerp(sy, h[1], e) - sw * 0.5;
    const o = Math.sin(Math.PI * u);
    out += i % 3 ? flake(x, y, (8 + 8 * (1 - e)) * k, u * 400, o) : sparkle(x, y, 7 * k, o, sparkleColor(i));
  }
  return out;
}

/** Glowing ribbons that spiral around the caster while a big spell is cast. */
function orbit(fx: FxEvent, t: number, dur: number, env: FxEnv, m: number): string {
  if (fx.mood === 'worried' || fx.kind === 'snowflakes' || m < 0.02) return '';
  const k = env.H / 1080;
  const cxp = fx.cx * env.W;
  const cyp = env.groundY - 0.25 * env.H;
  const o = clamp(Math.min(t / 0.5, (dur * 0.75 - t) / 0.6));
  if (o <= 0) return '';
  let out = '';
  for (let r = 0; r < 3; r++) {
    const rx = (150 + 40 * r) * k;
    const ry = (50 + 14 * r) * k;
    const yOff = (-90 + 90 * r) * k;
    const ph = t * (2.2 - 0.4 * r) * Math.PI + r * 2;
    // a ribbon = an arc of the ellipse (the front half reads as "around" her)
    const pts: string[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = ph + (i / 24) * Math.PI * 1.1;
      pts.push(`${n(cxp + rx * Math.cos(a))} ${n(cyp + yOff + ry * Math.sin(a))}`);
    }
    const d = 'M' + pts.join('L');
    out +=
      `<path d="${d}" fill="none" stroke="${ICE_MID}" stroke-width="${n(20 * k)}" stroke-linecap="round" opacity="${(0.35 * o).toFixed(2)}"/>` +
      `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="${n(6 * k)}" stroke-linecap="round" opacity="${(0.9 * o).toFixed(2)}"/>`;
    const a = ph + Math.PI * 1.1;
    out += sparkle(cxp + rx * Math.cos(a), cyp + yOff + ry * Math.sin(a), 12 * k, o, sparkleColor(r));
  }
  return out;
}

/** Frost spreading out over the snow from the caster's feet. */
function footFrost(fx: FxEvent, t: number, dur: number, env: FxEnv): string {
  if (fx.mood === 'worried' || fx.kind === 'frostWriting') return '';
  const k = env.H / 1080;
  const cxp = fx.cx * env.W;
  const R = 260 * k * easeOut(clamp(t / 1.4));
  const o = 1 - clamp((t - dur - 2) / 1.5);
  if (o <= 0 || R <= 0) return '';
  let out = '';
  for (let i = 0; i < 26; i++) {
    const a = rand(fx.from + 30, i) * 2 - 1;
    const px = cxp + a * 260 * k;
    if (Math.abs(px - cxp) > R) continue;
    const py = env.groundY + (4 + rand(fx.from + 31, i) * 50) * k;
    const g = clamp((R - Math.abs(px - cxp)) / (80 * k));
    out += flake(px, py, (10 + 10 * rand(fx.from + 32, i)) * k * g, i * 37, 0.85 * g * o, '#FFFFFF', ICE_MID);
  }
  return out;
}

/** Sparkles that hang in the air for a few seconds after a spell, slowly drifting up. */
function linger(fx: FxEvent, t: number, dur: number, env: FxEnv): string {
  if (fx.mood === 'worried') return '';
  const a = t - dur * 0.8;
  if (a < 0 || a > 5) return '';
  const k = env.H / 1080;
  const [tx, ty] = target(fx, dur, dur, env);
  let out = '';
  for (let i = 0; i < 22; i++) {
    const x = tx + (rand(fx.from + 40, i) - 0.5) * 520 * k + 20 * k * Math.sin(a * 0.8 + i);
    const y = ty + (rand(fx.from + 41, i) - 0.7) * 300 * k - a * 26 * k;
    const o = clamp(a / 0.6) * (1 - clamp((a - 3.5) / 1.5)) * (0.6 + 0.3 * Math.sin(a * 1.3 + i));
    out += sparkle(x, y, (5 + 6 * rand(fx.from + 42, i)) * k, o, sparkleColor(i));
  }
  return out;
}

/** Ice crystals sprouting from the ground (at the ends of what Elsa builds). */
export function crystals(x: number, y: number, k: number, g: number, seed: number, scaleBy = 1): string {
  if (g <= 0) return '';
  let out = '';
  for (let i = 0; i < 5; i++) {
    const ang = (rand(seed, i) - 0.5) * 60;
    const h = (40 + 60 * rand(seed + 1, i)) * k * g * scaleBy;
    const w = (12 + 8 * rand(seed + 2, i)) * k * scaleBy;
    const dx = (rand(seed + 3, i) - 0.5) * 60 * k * scaleBy;
    out +=
      `<g transform="translate(${n(x + dx)} ${n(y)}) rotate(${n(ang)})">` +
      `<path d="M${n(-w / 2)} 0L${n(-w / 2)} ${n(-h * 0.75)}L0 ${n(-h)}L${n(w / 2)} ${n(-h * 0.75)}L${n(w / 2)} 0Z" fill="${ICE}" stroke="${NAVY}" stroke-width="${n(3 * k)}" stroke-linejoin="round"/>` +
      `<path d="M${n(-w * 0.15)} ${n(-h * 0.1)}L${n(-w * 0.15)} ${n(-h * 0.7)}" stroke="#FFFFFF" stroke-width="${n(3 * k)}" stroke-linecap="round"/></g>`;
  }
  return out;
}

/** Luminous ribbons of light flowing from the hand to where the magic is building, with sparkles riding along. */
function stream(fx: FxEvent, t: number, from: [number, number] | null, to: [number, number], env: FxEnv, o = 1, count = 10): string {
  if (!from || o <= 0) return '';
  const k = env.H / 1080;
  let out = '';
  for (let r = 0; r < 3; r++) {
    const lift = (120 + 70 * r + 30 * Math.sin(t * 2 + r)) * k;
    const c: [number, number] = [(from[0] + to[0]) / 2 + (r - 1) * 60 * k, Math.min(from[1], to[1]) - lift];
    const d = `M${n(from[0])} ${n(from[1])}Q${n(c[0])} ${n(c[1])} ${n(to[0])} ${n(to[1])}`;
    const L = Math.hypot(to[0] - from[0], to[1] - from[1]) * 1.25;
    out +=
      `<path d="${d}" fill="none" stroke="${ICE_MID}" stroke-width="${n(22 * k)}" stroke-linecap="round" opacity="${(0.28 * o).toFixed(2)}"/>` +
      `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="${n(6 * k)}" stroke-linecap="round" stroke-dasharray="${n(L * 0.3)} ${n(L * 0.15)}" stroke-dashoffset="${n(-t * 700 * k - r * 90)}" opacity="${(0.95 * o).toFixed(2)}"/>`;
    for (let i = 0; i < count / 2; i++) {
      const u = (t * 1.1 + i / (count / 2) + r * 0.13) % 1;
      const x = (1 - u) ** 2 * from[0] + 2 * (1 - u) * u * c[0] + u * u * to[0];
      const y = (1 - u) ** 2 * from[1] + 2 * (1 - u) * u * c[1] + u * u * to[1];
      out += sparkle(x, y, (7 + 8 * Math.sin(Math.PI * u)) * k, o * Math.sin(Math.PI * u), sparkleColor(i + r));
    }
  }
  return out;
}

const origin = (fx: FxEvent, env: FxEnv): [number, number] => env.hand(fx) ?? [fx.cx * env.W + fx.dir * 60, env.groundY - 0.3 * env.H];

/** Calm snowflakes: from the raised hands a fountain of big flakes shoots up, bursts in a ring of
 * sparkles high in the air and drifts down over everyone. Shared with blender/lib/fx3d.py. */
export const FOUNTAIN = { t0: 0.7, t1: 1.6, rate: 55, life: 3.2, rise: 0.8, burst: 1.0 };

export function fountainFlake(i: number, age: number, dir: number, seed: number) {
  const { rise } = FOUNTAIN;
  const r1 = rand(seed, i);
  const r2 = rand(seed + 1, i);
  const r3 = rand(seed + 2, i);
  const r4 = rand(seed + 3, i);
  const a = Math.min(age / rise, 1);
  const e = 1 - (1 - a) ** 2;
  const spread = dir * (150 + 700 * r1) + (r4 * 2 - 1) * 280; // a shower over the others
  return {
    dx: spread * (1 - Math.exp(-1.5 * age)) + 22 * Math.sin(age * 2.3 + i),
    dy: -(160 + 120 * r2) * e + 150 * Math.max(0, age - rise) + 6 * Math.cos(age * 3 + i), // y down
    size: (24 + 26 * r3) * (0.55 + 0.45 * e),
    spin: (r3 - 0.5) * 300 * age,
    o: clamp(Math.min(age / 0.12, (FOUNTAIN.life - age) / 0.8)),
    depth: rand(seed + 4, i),
    r3,
  };
}

const snowflakes: Draw = (fx, t, dur, env) => {
  const k = env.H / 1080;
  const [ox, oy] = origin(fx, env);
  let front = '';
  if (fx.mood === 'worried') {
    // a nervous little puff that tumbles to the ground
    const rate = 24;
    const life = 2.2;
    const n0 = Math.floor(Math.min(t, dur * 0.75) * rate);
    for (let i = Math.max(0, Math.floor((t - life) * rate)); i <= n0; i++) {
      const age = t - i / rate;
      if (age < 0 || age > life) continue;
      const r1 = rand(fx.from, i);
      const r2 = rand(fx.from + 1, i);
      const r3 = rand(fx.from + 2, i);
      const x = ox + (r1 - 0.5) * 300 * k * age + 12 * k * Math.sin(age * 17 + i * 3);
      const y = oy - r2 * 170 * k * age + 90 * k * age * age + 10 * k * Math.cos(age * 13 + i);
      const o = fade(age, life, 0.15, 0.5);
      if (i % 3 === 2) front += sparkle(x, y, (8 + 7 * r3) * k, o, sparkleColor(i));
      else front += flake(x, y, (13 + 14 * r3) * k, (r3 - 0.5) * 400 * age, o);
    }
    return { back: '', front };
  }
  const { t0, t1, rate, life, burst } = FOUNTAIN;
  // 2D heads are big next to the arms: start above the head, not at the face, and keep the flakes a little smaller
  const top = oy - 150 * k;
  for (let i = Math.max(0, Math.floor((t - t0 - life) * rate)); i <= Math.floor((Math.min(t, t1) - t0) * rate); i++) {
    const age = t - t0 - i / rate;
    if (age < 0 || age > life) continue;
    const f = fountainFlake(i, age, fx.dir, fx.from);
    const x = ox + f.dx * k;
    const y = top + f.dy * k;
    if (i % 3 === 2) front += sparkle(x, y, (8 + 7 * f.r3) * k, f.o, sparkleColor(i));
    else front += flake(x, y, f.size * 0.7 * k, f.spin, f.o);
  }
  // the burst: a soft ring of sparkles opening high above the hands
  const u = (t - burst) / 1.2;
  if (u > 0 && u < 1) {
    const R = 320 * easeOut(u) * k;
    for (let j = 0; j < 14; j++) {
      const a = (j / 14) * Math.PI * 2 + fx.from;
      front += sparkle(ox + fx.dir * 40 * k + Math.cos(a) * R, top - 190 * k + Math.sin(a) * R * 0.6, (16 * (1 - u) + 4) * k, Math.sin(Math.PI * u) * 0.9, sparkleColor(j));
    }
  }
  return { back: '', front };
};

const frostWave: Draw = (fx, t, dur, env) => {
  const k = env.H / 1080;
  const cx = fx.cx * env.W;
  const span = Math.max(Math.abs(fx.x0 - fx.cx), Math.abs(fx.x1 - fx.cx)) * env.W;
  const maxR = Math.max(span + 80 * k, 0.4 * env.W);
  const u = clamp(t / dur);
  const R = maxR * easeOut(u);
  let back = '';
  let front = '';
  // frost flowers left behind on the snow
  for (let i = 0; i < 44; i++) {
    const px = cx + (rand(fx.from + 3, i) * 2 - 1) * maxR;
    const py = env.groundY + (6 + rand(fx.from + 4, i) * 80) * k;
    const reach = Math.abs(px - cx);
    if (R < reach) continue;
    const g = clamp((R - reach) / (120 * k));
    back += flake(px, py, (14 + 14 * rand(fx.from + 5, i)) * k * g, 30 * i, 0.9 * g, '#FFFFFF', ICE_MID);
  }
  for (let c = 0; c < 3; c++) {
    const px = cx + (c - 1) * 0.16 * env.W;
    const g = easeOutBack(clamp((R - Math.abs(px - cx)) / (200 * k)));
    back += crystals(px, env.groundY + 30 * k, k, g, fx.from + 80 + c * 7, 0.8);
  }
  // hidden tracks that light up as the wave passes over them
  if (fx.x0 !== fx.x1) {
    const a = fx.x0 * env.W;
    const b = fx.x1 * env.W;
    const step = 62 * k;
    const count = Math.floor(Math.abs(b - a) / step);
    for (let j = 0; j <= count; j++) {
      const px = a + Math.sign(b - a) * j * step;
      const py = env.groundY + (30 + (j % 2 ? -11 : 11)) * k;
      const reveal = clamp((R - Math.abs(px - cx)) / (70 * k));
      if (reveal <= 0) continue;
      const tw = 0.8 + 0.2 * Math.sin(2 * t + j);
      const d = Math.sign(b - a);
      back +=
        `<g transform="translate(${n(px)} ${n(py)}) scale(${(d * 1.5).toFixed(2)} 1.5)" opacity="${(reveal * tw).toFixed(2)}" fill="${ICE_MID}" stroke="${ICE_DEEP}" stroke-width="${(2 * k).toFixed(1)}">` +
        `<ellipse cx="${n(-8 * k)}" cy="0" rx="${n(10 * k)}" ry="${n(5 * k)}"/><circle cx="${n(8 * k)}" cy="${n(-5 * k)}" r="${n(3.5 * k)}"/><circle cx="${n(8 * k)}" cy="${n(5 * k)}" r="${n(3.5 * k)}"/></g>` +
        sparkle(px, py - 8 * k, 9 * k * reveal, reveal * tw);
    }
  }
  // the wave itself: a glittering ring spreading along the ground
  if (u < 1) {
    const o = 1 - easeInOut(clamp((u - 0.7) / 0.3));
    back +=
      `<ellipse cx="${n(cx)}" cy="${n(env.groundY + 20 * k)}" rx="${n(R)}" ry="${n(R * 0.12)}" fill="${ICE_MID}" opacity="${(0.12 * o).toFixed(2)}"/>` +
      `<ellipse cx="${n(cx)}" cy="${n(env.groundY + 20 * k)}" rx="${n(R)}" ry="${n(R * 0.12)}" fill="none" stroke="${ICE_MID}" stroke-width="${n(40 * k)}" opacity="${(0.35 * o).toFixed(2)}"/>` +
      `<ellipse cx="${n(cx)}" cy="${n(env.groundY + 20 * k)}" rx="${n(R)}" ry="${n(R * 0.12)}" fill="none" stroke="#FFFFFF" stroke-width="${n(8 * k)}" opacity="${o.toFixed(2)}"/>`;
    for (let i = 0; i < 24; i++) {
      const side = i % 2 ? 1 : -1;
      const yy = env.groundY + (20 + (rand(fx.from + 6, i) - 0.5) * 50) * k;
      front += sparkle(cx + side * R + (rand(fx.from + 7, i) - 0.5) * 60 * k, yy - 60 * k * rand(fx.from + 10, i + Math.floor(t * 6)), (10 + 8 * rand(fx.from + 8, i)) * k, o, sparkleColor(i));
    }
  }
  return { back, front };
};

const iceBridge: Draw = (fx, t, dur, env) => {
  const k = env.H / 1080;
  const a = fx.x0 * env.W;
  const b = fx.x1 * env.W;
  const L = Math.abs(b - a);
  const N = Math.max(5, Math.round(L / (64 * k)));
  let back = '';
  let front = '';
  let tip: [number, number] | null = null;
  const sweep = (t * 0.22) % 1.4; // slow shimmer moving across
  back += `<defs><linearGradient id="ice${fx.from}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.45" stop-color="${ICE}"/><stop offset="1" stop-color="${ICE_MID}"/></linearGradient></defs>`;
  // supports at the ends
  for (const [x, s] of [[a, 1], [b, -1]] as const) {
    back += `<path d="M${n(x - 10 * k)} ${n(env.groundY + 6 * k)} Q${n(x + s * 30 * k)} ${n(env.groundY - 30 * k)} ${n(x + s * 60 * k)} ${n(env.groundY + 6 * k)}Z" fill="${ICE_MID}" stroke="${NAVY}" stroke-width="${n(4 * k)}" opacity="${clamp(t / 0.4).toFixed(2)}"/>`;
  }
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N;
    const x = a + (b - a) * u;
    const y = surfaceY(fx, x, env.W, env.H, env.groundY)!;
    const dy = (surfaceY(fx, Math.min(Math.max(a, b), x + 1), env.W, env.H, env.groundY) ?? y) - y;
    const ang = (Math.atan2(dy, 1 * Math.sign(b - a) || 1) * 180) / Math.PI;
    const ti = (i / N) * dur * 0.8;
    const s = easeOutBack(clamp((t - ti) / 0.28));
    if (s <= 0) continue;
    const w = L / N + 8 * k;
    const h = 46 * k;
    const shine = clamp(1 - Math.abs(u - sweep) * 5);
    back +=
      `<g transform="translate(${n(x)} ${n(y + h / 2)}) rotate(${n(ang)}) scale(${s.toFixed(3)})">` +
      `<rect x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(8 * k)}" fill="url(#ice${fx.from})" stroke="${NAVY}" stroke-width="${n(4 * k)}"/>` +
      `<path d="M${n(-w / 2 + 6 * k)} ${n(h / 2 - 6 * k)}L${n(-w / 2 + 18 * k)} ${n(-h / 2 + 18 * k)}" stroke="#FFFFFF" stroke-width="${n(3 * k)}" stroke-linecap="round" opacity="0.7"/>` +
      `<path d="M${n(-w / 2 + 8 * k)} ${n(-h / 2 + 9 * k)}H${n(w / 2 - 10 * k)}" stroke="#FFFFFF" stroke-width="${n(6 * k)}" stroke-linecap="round" opacity="${(0.7 + 0.3 * shine).toFixed(2)}"/>` +
      // a post with an ice ball on every other block
      (i % 2 === 0
        ? `<rect x="${n(-5 * k)}" y="${n(-h / 2 - 46 * k)}" width="${n(10 * k)}" height="${n(48 * k)}" rx="${n(4 * k)}" fill="${ICE_MID}" stroke="${NAVY}" stroke-width="${n(3 * k)}"/><circle cy="${n(-h / 2 - 50 * k)}" r="${n(9 * k)}" fill="#FFFFFF" stroke="${NAVY}" stroke-width="${n(3 * k)}"/>`
        : '') +
      `</g>`;
    if (s > 0.2) tip = [x, y];
    const age = t - ti;
    if (age > 0 && age < 0.6) {
      for (let j = 0; j < 3; j++)
        front += sparkle(x + (rand(fx.from + i, j) - 0.5) * 50 * k, y - (10 + 40 * age) * k - j * 8 * k, (5 + 3 * j) * k, 1 - age / 0.6, sparkleColor(i + j));
    }
  }
  const cg = easeOutBack(clamp((t - dur * 0.75) / 0.6));
  back += crystals(a, env.groundY + 8 * k, k, cg, fx.from + 50) + crystals(b, env.groundY + 8 * k, k, cg, fx.from + 60);
  if (tip) front += stream(fx, t, env.hand(fx), tip, env, clamp((dur * 0.85 - t) / 0.4));
  return { back, front };
};

const iceSlide: Draw = (fx, t, dur, env) => {
  const k = env.H / 1080;
  const a = fx.x0 * env.W;
  const b = fx.x1 * env.W;
  const p = easeInOut(clamp(t / (dur * 0.85)));
  const M = 70;
  const pts: [number, number][] = [];
  for (let i = 0; i <= M * p; i++) {
    const x = a + ((b - a) * i) / M;
    pts.push([x, surfaceY(fx, x, env.W, env.H, env.groundY)!]);
  }
  if (pts.length < 2) return { back: '', front: '' };
  const d = 'M' + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L');
  const dHi = 'M' + pts.map(([x, y]) => `${n(x)} ${n(y - 8 * k)}`).join('L');
  let back = '';
  // ice pillars under the high part
  for (let i = 1; i < pts.length - 1; i += 9) {
    const [x, y] = pts[i];
    if (env.groundY - y < 60 * k) continue;
    back += `<rect x="${n(x - 15 * k)}" y="${n(y + 14 * k)}" width="${n(30 * k)}" height="${n(env.groundY - y - 10 * k)}" rx="${n(8 * k)}" fill="${ICE_MID}" stroke="${NAVY}" stroke-width="${n(4 * k)}"/>`;
  }
  const dRail = 'M' + pts.map(([x, y]) => `${n(x)} ${n(y - 26 * k)}`).join('L');
  back +=
    `<path d="${dRail}" fill="none" stroke="${NAVY}" stroke-width="${n(14 * k)}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${dRail}" fill="none" stroke="#FFFFFF" stroke-width="${n(7 * k)}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="${NAVY}" stroke-width="${n(56 * k)}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="${ICE}" stroke-width="${n(44 * k)}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${dHi}" fill="none" stroke="#FFFFFF" stroke-width="${n(8 * k)}" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>`;
  let front = '';
  back += crystals(b, env.groundY + 8 * k, k, easeOutBack(clamp((t - dur * 0.85) / 0.6)), fx.from + 70, 1.2);
  if (p < 1) {
    const [tx, ty] = pts[pts.length - 1];
    for (let j = 0; j < 8; j++) front += sparkle(tx + (rand(fx.from, j + Math.floor(t * 8)) - 0.5) * 80 * k, ty - (rand(fx.from + 1, j) * 60) * k, (9 + 7 * rand(fx.from + 2, j)) * k, 0.95, sparkleColor(j));
    front += stream(fx, t, env.hand(fx), [tx, ty], env);
  }
  return { back, front };
};

const snowCreature: Draw = (fx, t, dur, env) => {
  const k = env.H / 1080;
  const T: [number, number] = [fx.x1 * env.W, env.groundY - 70 * k];
  const u = clamp(t / (dur * 0.72));
  let front = '';
  if (u < 1) {
    front += stream(fx, t, env.hand(fx), T, env, 1 - u);
    for (let i = 0; i < 56; i++) {
      const th = rand(fx.from, i) * Math.PI * 2 + u * 3.5 * Math.PI * 2;
      const R = 240 * k * (1 - u) ** 1.3 + 6 * k;
      const x = T[0] + R * Math.cos(th);
      const y = T[1] + R * 0.55 * Math.sin(th) - (1 - u) * 50 * k * rand(fx.from + 1, i);
      const o = clamp(u * 4) * (1 - easeInOut(clamp((u - 0.85) / 0.15)));
      front += i % 4 === 0 ? sparkle(x, y, 10 * k, o, sparkleColor(i)) : flake(x, y, (10 + 9 * rand(fx.from + 2, i)) * k, th * 50, o);
    }
  }
  // puff of sparkles as the creature comes alive
  const b = t - dur * 0.72;
  if (b > 0 && b < 0.7) {
    for (let i = 0; i < 12; i++) {
      const th = (i / 12) * Math.PI * 2;
      const R = 160 * k * easeOut(b / 0.7);
      front += sparkle(T[0] + R * Math.cos(th), T[1] + R * 0.6 * Math.sin(th), (12 - 5 * (b / 0.7)) * k, 1 - b / 0.7, sparkleColor(i));
    }
  }
  return { back: '', front };
};

const nightLight: Draw = (fx, t, _dur, env) => {
  const k = env.H / 1080;
  const P: [number, number] = [fx.x1 * env.W, fx.y * env.H];
  const g = easeOutBack(clamp(t / 1.0));
  const breathe = 1 + 0.04 * Math.sin((2 * Math.PI * t) / 3.2);
  const id = `nl${fx.from}`;
  let front =
    `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#EAF7FF" stop-opacity="0.8"/><stop offset="0.45" stop-color="${ICE_MID}" stop-opacity="0.3"/><stop offset="1" stop-color="${ICE_MID}" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="${n(P[0])}" cy="${n(P[1])}" r="${n(260 * k * g * breathe)}" fill="url(#${id})"/>` +
    flake(P[0], P[1], 66 * k * g, 8 * Math.sin(t * 0.5), 1);
  for (let i = 0; i < 7; i++) {
    const th = (i / 7) * Math.PI * 2 + t * 0.6;
    front += sparkle(P[0] + 120 * k * g * Math.cos(th), P[1] + 120 * k * g * Math.sin(th), 10 * k * g, 0.85, sparkleColor(i));
  }
  front += stream(fx, t, env.hand(fx), P, env, clamp((_dur * 0.85 - t) / 0.4));
  return { back: '', front };
};

const frostWriting: Draw = (fx, t, dur, env) => {
  const k = env.H / 1080;
  const text = fx.text ?? '';
  const size = 150 * k;
  const cx = fx.x1 * env.W;
  const cy = fx.y * env.H;
  const tw = 0.56 * size * [...text].length;
  const left = cx - tw / 2;
  const p = easeInOut(clamp(t / (dur * 0.85)));
  const id = `fw${fx.from}`;
  let front =
    `<defs><clipPath id="${id}c"><rect x="${n(left - 30 * k)}" y="${n(cy - size)}" width="${n((tw + 60 * k) * p)}" height="${n(size * 1.5)}"/></clipPath>` +
    `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="${ICE}"/></linearGradient></defs>` +
    `<g clip-path="url(#${id}c)"><text x="${n(cx)}" y="${n(cy)}" text-anchor="middle" font-family="'Baloo 2','Trebuchet MS','DejaVu Sans',sans-serif" font-weight="800" font-size="${n(size)}" fill="url(#${id}g)" stroke="${NAVY}" stroke-width="${n(10 * k)}" stroke-linejoin="round" paint-order="stroke">${text}</text></g>`;
  if (p > 0 && p < 1) {
    const ex = left - 30 * k + (tw + 60 * k) * p;
    front += stream(fx, t, env.hand(fx), [ex, cy - size * 0.35], env);
    for (let j = 0; j < 10; j++) front += sparkle(ex + (rand(fx.from, j) - 0.5) * 30 * k, cy - size * 0.8 + rand(fx.from + 1, j + Math.floor(t * 10)) * size, (6 + 5 * rand(fx.from + 2, j)) * k, 0.95, sparkleColor(j));
  }
  // a few frost glints that stay on the letters
  for (let j = 0; j < 14; j++) {
    const gx = left + rand(fx.from + 3, j) * tw;
    if (gx > left + tw * p) continue;
    front += sparkle(gx, cy - size * (0.2 + 0.5 * rand(fx.from + 4, j)), 9 * k, 0.6 + 0.3 * Math.sin(t * 1.5 + j), sparkleColor(j));
  }
  return { back: '', front };
};

const wobble: Draw = (fx, t, dur, env) => {
  // worried magic: an erratic flurry that balls up into a giant snowball, rolls away and ends in a
  // snowdrift (silly, never scary). Geometry shared with riders via wobbleBall().
  const k = env.H / 1080;
  const ball = wobbleBall(fx, t, dur, env.W, env.H, env.groundY);
  const C: [number, number] = [ball.x0, env.groundY - 140 * k];
  let back = '';
  let front = '';
  let cover = '';
  const ua = clamp(t / (dur * 0.42));
  if (t < dur * 0.5) {
    for (let i = 0; i < 40; i++) {
      const th = rand(fx.from, i) * Math.PI * 2 + t * (2 + rand(fx.from + 1, i) * 3) * (i % 2 ? 1 : -1) * Math.PI;
      const R = (40 + 170 * ua) * k * (0.6 + 0.4 * rand(fx.from + 2, i));
      const jit = 12 * k * Math.sin(t * 19 + i * 2.3);
      const x = C[0] + R * Math.cos(th) + jit;
      const y = C[1] + R * 0.8 * Math.sin(th) + jit * 0.6;
      const o = clamp(t / 0.2) * (1 - easeInOut(clamp((t - dur * 0.38) / (dur * 0.12))));
      front += i % 4 === 0 ? sparkle(x, y, 10 * k, o, sparkleColor(i)) : flake(x, y, (11 + 10 * rand(fx.from + 3, i)) * k, th * 80, o);
    }
  }
  if (ball.R > 0.5) {
    const { x, y, R, rot } = ball;
    back +=
      `<g transform="translate(${n(x)} ${n(y)})">` +
      `<circle r="${n(R)}" fill="#FFFFFF" stroke="${NAVY}" stroke-width="${n(6 * k)}"/>` +
      `<path d="M${n(R * 0.45)} ${n(-R * 0.75)} Q${n(R * 1.05)} 0 ${n(R * 0.3)} ${n(R * 0.88)} Q${n(R * 0.8)} 0 ${n(R * 0.45)} ${n(-R * 0.75)}Z" fill="#DCEBF7"/>` +
      `<g transform="rotate(${n(rot)})" fill="none" stroke="#C9DCEB" stroke-width="${n(5 * k)}" stroke-linecap="round">` +
      `<path d="M${n(-R * 0.5)} ${n(-R * 0.3)} q${n(R * 0.2)} ${n(-R * 0.15)} ${n(R * 0.35)} 0"/><path d="M${n(-R * 0.1)} ${n(R * 0.45)} q${n(R * 0.2)} ${n(R * 0.1)} ${n(R * 0.35)} ${n(-R * 0.05)}"/><path d="M${n(R * 0.2)} ${n(-R * 0.55)} q${n(R * 0.12)} ${n(R * 0.1)} ${n(R * 0.25)} ${n(R * 0.02)}"/></g></g>`;
    const uc = clamp((t - dur * 0.55) / (dur * 0.45));
    if (uc > 0 && uc < 1) for (let j = 0; j < 4; j++) front += flake(x - fx.dir * (R + 10 * k * j), env.groundY - 10 * k - 20 * k * rand(fx.from + 9, j + Math.floor(t * 12)), 7 * k, t * 300, 0.8);
  }
  if (ball.drift > 0) {
    // the snowdrift: a soft white mound, drawn in front of whoever landed in it
    const R0 = SNOWBALL_R * k;
    const h = R0 * 1.25 * ball.drift;
    const hw = R0 * (1.2 + 0.7 * ball.drift);
    const x = ball.x;
    const g = env.groundY + 8 * k;
    // snow below the ground line too (white, no outline), so whoever sank in is hidden up to the neck
    cover += `<path d="M${n(x - hw)} ${n(g - 2 * k)} H${n(x + hw)} L${n(x + hw * 0.9)} ${n(g + 130 * k)} H${n(x - hw * 0.9)}Z" fill="#FFFFFF" stroke="none"/>`;
    cover +=
      `<path d="M${n(x - hw)} ${n(g)} C${n(x - hw * 0.8)} ${n(g - h * 0.55)} ${n(x - hw * 0.55)} ${n(g - h * 0.95)} ${n(x - hw * 0.2)} ${n(g - h)} ` +
      `C${n(x + hw * 0.05)} ${n(g - h * 1.04)} ${n(x + hw * 0.1)} ${n(g - h * 0.86)} ${n(x + hw * 0.3)} ${n(g - h * 0.9)} ` +
      `C${n(x + hw * 0.6)} ${n(g - h * 0.95)} ${n(x + hw * 0.85)} ${n(g - h * 0.5)} ${n(x + hw)} ${n(g)}Z" fill="#FFFFFF" stroke="${NAVY}" stroke-width="${n(6 * k)}" stroke-linejoin="round"/>` +
      `<path d="M${n(x + hw * 0.2)} ${n(g - h * 0.55)} q${n(hw * 0.25)} ${n(-h * 0.08)} ${n(hw * 0.45)} ${n(h * 0.2)}" fill="none" stroke="#C9DCEB" stroke-width="${n(6 * k)}" stroke-linecap="round"/>` +
      `<path d="M${n(x - hw * 0.65)} ${n(g - h * 0.35)} q${n(hw * 0.15)} ${n(-h * 0.12)} ${n(hw * 0.3)} ${n(-h * 0.06)}" fill="none" stroke="#C9DCEB" stroke-width="${n(5 * k)}" stroke-linecap="round"/>`;
    // PUFF: a burst of snow when the ball hits the drift
    const tp = t - dur;
    if (tp > 0 && tp < 1.2) {
      const o = 1 - easeInOut(clamp((tp - 0.4) / 0.8));
      for (let i = 0; i < 22; i++) {
        const a = Math.PI * (0.05 + 0.9 * rand(fx.from + 21, i));
        const sp = (120 + 220 * rand(fx.from + 22, i)) * k;
        const px = x + Math.cos(a) * sp * Math.min(1, tp * 2.2) * (i % 2 ? 1 : -1);
        const py = g - h * 0.6 - Math.sin(a) * sp * Math.min(1, tp * 2.2) + 260 * k * tp * tp;
        front += flake(px, py, (9 + 8 * rand(fx.from + 23, i)) * k, tp * 200 + i * 30, o);
      }
    }
  }
  return { back, front, cover };
};

/** A frost star breathed onto a window: six frosty arms with side branches grow out from the middle, and stay. */
const frostStar: Draw = (fx, t, dur, env) => {
  const k = env.H / 1080;
  const P: [number, number] = [fx.x1 * env.W, fx.y * env.H];
  const g = easeInOut(clamp((t - dur * 0.25) / (dur * 0.6)));
  const R = 54 * k * g;
  let front = '';
  if (g > 0) {
    let d = '';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      const ex = P[0] + Math.cos(a) * R;
      const ey = P[1] + Math.sin(a) * R;
      d += `M${n(P[0])} ${n(P[1])}L${n(ex)} ${n(ey)}`;
      for (const f of [0.45, 0.72]) {
        const bx = P[0] + Math.cos(a) * R * f;
        const by = P[1] + Math.sin(a) * R * f;
        for (const sd of [-1, 1]) d += `M${n(bx)} ${n(by)}L${n(bx + Math.cos(a + sd * 0.75) * R * 0.28)} ${n(by + Math.sin(a + sd * 0.75) * R * 0.28)}`;
      }
    }
    front +=
      `<circle cx="${n(P[0])}" cy="${n(P[1])}" r="${n(R * 1.25)}" fill="${ICE}" opacity="${(0.35 * g).toFixed(2)}"/>` +
      `<path d="${d}" fill="none" stroke="${ICE_DEEP}" stroke-width="${n(7 * k)}" stroke-linecap="round" opacity="${(0.8 * g).toFixed(2)}"/>` +
      `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="${n(3.5 * k)}" stroke-linecap="round"/>`;
    for (let j = 0; j < 5; j++) {
      const th = (j / 5) * Math.PI * 2 + t * 0.4;
      front += sparkle(P[0] + R * 1.1 * Math.cos(th), P[1] + R * 1.1 * Math.sin(th), 6 * k, 0.5 + 0.3 * Math.sin(t * 1.3 + j), sparkleColor(j));
    }
  }
  if (t < dur * 0.8) front += stream(fx, t, env.hand(fx), P, env, clamp((dur * 0.8 - t) / 0.4), 7);
  return { back: '', front };
};

/** A five-pointed ice star with a navy outline and a white glint. */
function iceStarShape(x: number, y: number, r: number, rot: number, glow: number): string {
  if (r < 0.5) return '';
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rr = i % 2 ? r * 0.48 : r;
    d += `${i ? 'L' : 'M'}${n(Math.cos(a) * rr)} ${n(Math.sin(a) * rr)}`;
  }
  return (
    `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)})">` +
    (glow > 0 ? `<circle r="${n(r * 2.1)}" fill="${ICE}" opacity="${(0.4 * glow).toFixed(2)}"/>` : '') +
    `<path d="${d}Z" fill="${ICE}" stroke="${NAVY}" stroke-width="${n(Math.max(2, r * 0.09))}" stroke-linejoin="round"/>` +
    `<path d="${d}Z" fill="#FFFFFF" transform="scale(0.55)" opacity="0.75"/>` +
    `<path d="M${n(-r * 0.25)} ${n(-r * 0.55)} L${n(-r * 0.05)} ${n(-r * 0.2)}" stroke="#FFFFFF" stroke-width="${n(r * 0.08)}" stroke-linecap="round"/>` +
    `</g>`
  );
}

/** Elsa shapes an ice star between her hands; it floats up to (x1, y) (the tree top) and stays, glowing softly. */
const iceStar: Draw = (fx, t, dur, env) => {
  const k = env.H / 1080;
  const P: [number, number] = [fx.x1 * env.W, fx.y * env.H];
  const h = env.hand(fx) ?? origin(fx, env);
  const form = easeOutBack(clamp((t - dur * 0.12) / (dur * 0.3)));
  const fly = easeInOut(clamp((t - dur * 0.45) / (dur * 0.4)));
  // once it has risen it stays at the top, even after Elsa's hands have moved on
  const x = fly >= 1 ? P[0] : lerp(h[0], P[0], fly);
  const y = fly >= 1 ? P[1] : lerp(h[1] - 30 * k, P[1], fly) - Math.sin(Math.PI * fly) * 60 * k;
  const r = (30 + 22 * fly) * k * form;
  const settled = clamp((t - dur * 0.85) / 0.6);
  const breathe = 1 + 0.04 * Math.sin((2 * Math.PI * t) / 3);
  let front = iceStarShape(x, y, r * (settled > 0 ? breathe : 1), 8 * Math.sin(t * 0.7) * (1 - settled), 0.4 + 0.6 * settled);
  const trail = fly > 0 && fly < 1 ? 1 : 0;
  for (let j = 0; j < 10 * trail; j++) {
    const b = clamp(fly - j * 0.03);
    front += sparkle(lerp(h[0], P[0], b) + (rand(fx.from, j) - 0.5) * 30 * k, lerp(h[1], P[1], b) - Math.sin(Math.PI * b) * 60 * k, (5 + 5 * rand(fx.from + 1, j)) * k, 0.9 - j * 0.07, sparkleColor(j));
  }
  for (let j = 0; j < 6 * settled; j++) {
    const th = (j / 6) * Math.PI * 2 + t * 0.5;
    front += sparkle(P[0] + r * 1.6 * Math.cos(th), P[1] + r * 1.6 * Math.sin(th), 6 * k, 0.55 + 0.25 * Math.sin(t * 1.4 + j), sparkleColor(j));
  }
  return { back: '', front };
};

/** A frosty breath: a little stream of flakes and sparkles to (x1, y), ending in a puff of frost there. */
const frostBreath: Draw = (fx, t, dur, env) => {
  const k = env.H / 1080;
  const P: [number, number] = [fx.x1 * env.W, fx.y * env.H];
  let front = '';
  if (t < dur * 0.7) front += stream(fx, t, env.hand(fx), P, env, clamp((dur * 0.7 - t) / 0.3), 9);
  const b = (t - dur * 0.45) / (dur * 0.55);
  if (b > 0 && b < 1) {
    for (let i = 0; i < 14; i++) {
      const th = (i / 14) * Math.PI * 2;
      const R = 70 * k * easeOut(b);
      front += i % 2 ? sparkle(P[0] + R * Math.cos(th), P[1] + R * 0.6 * Math.sin(th), (9 - 4 * b) * k, 1 - b, sparkleColor(i)) : flake(P[0] + R * Math.cos(th), P[1] + R * 0.6 * Math.sin(th), (10 - 4 * b) * k, th * 60, 1 - b);
    }
  }
  return { back: '', front };
};

/** The centre of a snow globe held in both hands (the globe prop sits on the hands, its glass ~70 units up). */
function globeCentre(fx: FxEvent, env: FxEnv): [number, number] {
  const k = env.H / 1080;
  const h = env.hand(fx) ?? origin(fx, env);
  return [h[0], h[1] - 98 * k];
}

/** Snow swirling inside a snow globe after it is shaken, then settling slowly (clipped to the glass). */
const globeSnow: Draw = (fx, t, dur, env) => {
  const k = env.H / 1080;
  const [cx, cy] = globeCentre(fx, env);
  const R = 66 * k;
  const id = `gs${fx.from}`;
  const settle = clamp((t - dur * 0.35) / (dur * 0.65));
  let flakes = '';
  for (let i = 0; i < 26; i++) {
    const th = rand(fx.from, i) * Math.PI * 2 + t * (2.4 - 2 * settle) * (i % 2 ? 1 : -1);
    const rr = R * 0.8 * Math.sqrt(rand(fx.from + 1, i));
    const fall = settle * (R * 0.75 - rr * Math.sin(th));
    flakes += `<circle cx="${n(cx + rr * Math.cos(th))}" cy="${n(cy + rr * Math.sin(th) + fall)}" r="${n((2.5 + 2 * rand(fx.from + 2, i)) * k)}" fill="#FFFFFF" stroke="${ICE_DEEP}" stroke-width="${n(0.8 * k)}"/>`;
  }
  const o = clamp(t / 0.3) * (1 - clamp((t - dur - 1) / 1));
  return { back: '', front: `<defs><clipPath id="${id}"><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(R)}"/></clipPath></defs><g clip-path="url(#${id})" opacity="${o.toFixed(2)}">${flakes}</g>` };
};

const DRAW: Record<FxEvent['kind'], Draw> = { snowflakes, frostWave, iceBridge, iceSlide, snowCreature, nightLight, frostWriting, wobble, frostStar, iceStar, frostBreath, globeSnow };
