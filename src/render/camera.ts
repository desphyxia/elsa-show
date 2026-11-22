// A gentle automatic camera: when Elsa casts, it eases in toward her, holds while the
// magic gathers, then pulls back to reveal the result. No cuts, nothing fast.
import type { FxEvent } from '../fx';
import { clamp, easeInOut } from '../motion/core';

export interface Camera {
  zoom: number;
  /** Stage point (px) the camera centres on. */
  cx: number;
  cy: number;
}

/** How much each spell pushes in (big building spells push more). */
const PUSH: Record<FxEvent['kind'], number> = {
  snowflakes: 0.16,
  frostWave: 0.12,
  iceBridge: 0.18,
  iceSlide: 0.14,
  snowCreature: 0.22,
  nightLight: 0.24,
  frostWriting: 0.08,
  wobble: 0.14,
};

export function cameraAt(fxList: FxEvent[], frame: number, fps: number, W: number, H: number, groundY: number): Camera {
  let zoom = 1;
  let cx = W / 2;
  let cy = H / 2;
  let wSum = 0;
  let fxSum = 0;
  let fySum = 0;
  for (const fx of fxList) {
    const t = (frame - fx.from) / fps;
    const dur = fx.durationInFrames / fps;
    // in over 0.9 s, hold, then pull back over the last 35% (+ 0.8 s after)
    const inW = easeInOut(clamp(t / 0.9));
    const outW = 1 - easeInOut(clamp((t - dur * 0.65) / (dur * 0.35 + 0.8)));
    const w = Math.min(inW, outW);
    if (w <= 0) continue;
    // focus between the caster and where the magic lands, a little above the ground
    const target = fx.kind === 'frostWave' ? fx.cx : (fx.cx * 2 + fx.x1) / 3;
    const fx_ = clamp(target, 0.15, 0.85) * W;
    const fy = groundY - 0.32 * H;
    zoom = Math.max(zoom, 1 + PUSH[fx.kind] * w);
    wSum += w;
    fxSum += fx_ * w;
    fySum += fy * w;
  }
  if (wSum > 0) {
    const k = Math.min(1, wSum);
    cx = lerp(W / 2, fxSum / wSum, k);
    cy = lerp(H / 2, fySum / wSum, k);
  }
  // keep frost writing and night lights that are already showing in the frame
  for (const fx of fxList) {
    if ((fx.kind !== 'frostWriting' && fx.kind !== 'nightLight') || frame < fx.from || frame > fx.until) continue;
    const top = fx.y * H - (fx.kind === 'frostWriting' ? 0.16 : 0.2) * H;
    // the top of the view (cy - H/2z) must stay above it: lower the zoom if needed
    const needed = H / (2 * Math.max(1e-3, cy - top));
    if (top < cy - H / (2 * zoom)) zoom = Math.max(1, Math.min(zoom, needed));
    cy = Math.min(cy, top + H / (2 * zoom));
  }
  // keep the frame inside the stage
  const hw = W / (2 * zoom);
  const hh = H / (2 * zoom);
  cx = clamp(cx, hw, W - hw);
  cy = clamp(cy, hh, H - hh);
  return { zoom, cx, cy };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const cameraTransform = (c: Camera, W: number, H: number) =>
  `translate(${(W / 2).toFixed(1)} ${(H / 2).toFixed(1)}) scale(${c.zoom.toFixed(4)}) translate(${(-c.cx).toFixed(1)} ${(-c.cy).toFixed(1)})`;
