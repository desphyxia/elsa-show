// Follow-through: braids, capes, ears, tails and twigs swing behind the movement
// as damped springs driven by the character's acceleration. Deterministic: the
// whole track is simulated once per timeline.
import type { SecondarySpec } from '../rig/types';

/** Simulate one spring. ax/ay: acceleration per frame in frame units/s². Returns degrees per frame. */
export function springTrack(spec: SecondarySpec, ax: Float32Array, ay: Float32Array, fps: number): Float32Array {
  const k = spec.stiffness ?? 70;
  const c = spec.damping ?? 8;
  const drive = spec.axis === 'x' ? ax : ay;
  const out = new Float32Array(drive.length);
  const sub = 4;
  const dt = 1 / fps / sub;
  let th = 0;
  let om = 0;
  for (let f = 0; f < drive.length; f++) {
    const d = spec.gain * drive[f];
    for (let i = 0; i < sub; i++) {
      om += (-k * th - c * om + d) * dt;
      th += om * dt;
    }
    out[f] = Math.max(-35, Math.min(35, th));
  }
  return out;
}

/** Second difference of a position track (per frame) -> acceleration in units/s². */
export function accel(pos: Float32Array, fps: number): Float32Array {
  const out = new Float32Array(pos.length);
  for (let f = 1; f < pos.length - 1; f++) out[f] = (pos[f + 1] - 2 * pos[f] + pos[f - 1]) * fps * fps;
  return out;
}
