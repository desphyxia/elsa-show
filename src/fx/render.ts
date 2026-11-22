// Drawing the magic. Structures (bridge, slide, frost, snowball) go behind the
// characters; flying snowflakes and sparkles go in front. Everything is a pure
// function of time, so frames can be rendered in any order.
import { clamp, easeInOut, lerp, rand } from '../motion/core';
import { PERSISTS, surfaceY, type FxEvent } from './index';

export interface FxEnv {
  W: number;
  H: number;
  groundY: number;
  fps: number;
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

interface Layers {
  back: string;
  front: string;
}

export function renderFx(list: FxEvent[], frame: number, env: FxEnv): Layers {
  const out: Layers = { back: '', front: '' };
  for (const fx of list) {
    if (frame < fx.from || frame > fx.until) continue;
    const t = (frame - fx.from) / env.fps;
    const dur = fx.durationInFrames / env.fps;
    if (!PERSISTS[fx.kind] && t > dur + 2) continue;
    const r = DRAW[fx.kind](fx, t, dur, env);
    out.back += r.back;
    out.front += (fx.mood === 'calm' ? aura(fx, t, dur, env) : '') + r.front;
  }
  return out;
}

type Draw = (fx: FxEvent, t: number, dur: number, env: FxEnv) => Layers;

/** A soft glow around the caster's hands while the spell is being cast (steady, no flicker). */
function aura(fx: FxEvent, t: number, dur: number, env: FxEnv): string {
  const h = env.hand(fx);
  if (!h) return '';
  const k = env.H / 1080;
  const o = clamp(Math.min(t / 0.3, (dur * 0.85 - t) / 0.4));
  if (o <= 0) return '';
  const id = `au${fx.from}`;
  return (
    `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.9"/><stop offset="0.4" stop-color="${ICE_MID}" stop-opacity="0.45"/><stop offset="1" stop-color="${ICE_MID}" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="${n(h[0])}" cy="${n(h[1])}" r="${n(70 * k * (0.9 + 0.1 * Math.sin(t * 3)))}" fill="url(#${id})" opacity="${o.toFixed(2)}"/>`
  );
}

/** A ribbon of sparkles flowing from the hand to where the magic is building. */
function stream(fx: FxEvent, t: number, from: [number, number] | null, to: [number, number], env: FxEnv, o = 1, count = 14): string {
  if (!from || o <= 0) return '';
  const k = env.H / 1080;
  const c: [number, number] = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 140 * k];
  let out = '';
  for (let i = 0; i < count; i++) {
    const u = (t * 1.1 + i / count) % 1;
    const x = (1 - u) ** 2 * from[0] + 2 * (1 - u) * u * c[0] + u * u * to[0];
    const y = (1 - u) ** 2 * from[1] + 2 * (1 - u) * u * c[1] + u * u * to[1] + 10 * k * Math.sin(u * 9 + i);
    const size = (7 + 9 * Math.sin(Math.PI * u)) * k;
    const oo = o * Math.sin(Math.PI * u);
    out += i % 3 === 0 ? flake(x, y, size * 1.3, u * 300 + i * 40, oo) : sparkle(x, y, size, oo, sparkleColor(i));
  }
  return out;
}

const origin = (fx: FxEvent, env: FxEnv): [number, number] => env.hand(fx) ?? [fx.cx * env.W + fx.dir * 60, env.groundY - 0.3 * env.H];

const snowflakes: Draw = (fx, t, dur, env) => {
  const k = env.H / 1080;
  const [ox, oy] = origin(fx, env);
  const worried = fx.mood === 'worried';
  const rate = 24;
  const life = 2.2;
  let front = '';
  const n0 = Math.floor(Math.min(t, dur * 0.75) * rate);
  for (let i = Math.max(0, Math.floor((t - life) * rate)); i <= n0; i++) {
    const age = t - i / rate;
    if (age < 0 || age > life) continue;
    const r1 = rand(fx.from, i);
    const r2 = rand(fx.from + 1, i);
    const r3 = rand(fx.from + 2, i);
    let x: number;
    let y: number;
    if (!worried) {
      x = ox + fx.dir * (90 + 170 * r1) * k * age + 18 * k * Math.sin(age * 3 + i);
      y = oy - (60 + 160 * r2) * k * age + 45 * k * age * age;
    } else {
      x = ox + (r1 - 0.5) * 300 * k * age + 12 * k * Math.sin(age * 17 + i * 3);
      y = oy - (r2 * 170) * k * age + 90 * k * age * age + 10 * k * Math.cos(age * 13 + i);
    }
    const o = fade(age, life, 0.15, 0.5);
    if (i % 3 === 2) front += sparkle(x, y, (8 + 7 * r3) * k, o, sparkleColor(i));
    else front += flake(x, y, (13 + 14 * r3) * k, (r3 - 0.5) * 400 * age, o);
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
      `<rect x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(8 * k)}" fill="${ICE}" stroke="${NAVY}" stroke-width="${n(4 * k)}"/>` +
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
  // worried magic: an erratic flurry that balls up into a giant snowball and rolls away (silly, never scary)
  const k = env.H / 1080;
  const [hx] = origin(fx, env);
  const C: [number, number] = [hx + fx.dir * 150 * k, env.groundY - 140 * k];
  let back = '';
  let front = '';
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
  const grow = easeOutBack(clamp((t - dur * 0.35) / (dur * 0.18)));
  if (grow > 0) {
    const R = 125 * k * grow;
    const xb = C[0];
    const xEnd = fx.x1 * env.W;
    const uc = clamp((t - dur * 0.55) / (dur * 0.45));
    const x = lerp(xb, xEnd, uc * uc);
    const rot = ((x - xb) / Math.max(R, 1)) * (180 / Math.PI);
    const y = env.groundY - R - 6 * k * Math.abs(Math.sin(uc * 9));
    back +=
      `<g transform="translate(${n(x)} ${n(y)})">` +
      `<circle r="${n(R)}" fill="#FFFFFF" stroke="${NAVY}" stroke-width="${n(6 * k)}"/>` +
      `<path d="M${n(R * 0.45)} ${n(-R * 0.75)} Q${n(R * 1.05)} 0 ${n(R * 0.3)} ${n(R * 0.88)} Q${n(R * 0.8)} 0 ${n(R * 0.45)} ${n(-R * 0.75)}Z" fill="#DCEBF7"/>` +
      `<g transform="rotate(${n(rot)})" fill="none" stroke="#C9DCEB" stroke-width="${n(5 * k)}" stroke-linecap="round">` +
      `<path d="M${n(-R * 0.5)} ${n(-R * 0.3)} q${n(R * 0.2)} ${n(-R * 0.15)} ${n(R * 0.35)} 0"/><path d="M${n(-R * 0.1)} ${n(R * 0.45)} q${n(R * 0.2)} ${n(R * 0.1)} ${n(R * 0.35)} ${n(-R * 0.05)}"/><path d="M${n(R * 0.2)} ${n(-R * 0.55)} q${n(R * 0.12)} ${n(R * 0.1)} ${n(R * 0.25)} ${n(R * 0.02)}"/></g></g>`;
    if (uc > 0 && uc < 1) for (let j = 0; j < 4; j++) front += flake(x - fx.dir * (R + 10 * k * j), env.groundY - 10 * k - 20 * k * rand(fx.from + 9, j + Math.floor(t * 12)), 7 * k, t * 300, 0.8);
  }
  return { back, front };
};

const DRAW: Record<FxEvent['kind'], Draw> = { snowflakes, frostWave, iceBridge, iceSlide, snowCreature, nightLight, frostWriting, wobble };
