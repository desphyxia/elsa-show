// Generators for eyes and mouths, shared by all characters so construction
// stays identical across the cast (see design/style-guide.md).
import type { EyeSpec, MouthShape, MouthSpec, Vec2 } from './types';

const n = (v: number) => Math.round(v * 100) / 100;

export interface EyeState {
  closed: boolean;
  /** Laughing ^^ arc instead of an open eye. */
  happy?: boolean;
  lid: number; // 0..1
  look: Vec2; // -1..1
  scale: number;
  /** 0..1: both eyes look in at the nose (Olof looking at his own nose). */
  cross?: number;
}

export function renderEye(
  spec: EyeSpec,
  st: EyeState,
  outline: { color: string; width: number },
  clipId: string
): string {
  const [cx, cy] = spec.c;
  const { rx, ry } = spec;
  const ow = Math.max(4, outline.width - 1);
  // cross-eyed coal eyes: the solid coals can't roll inside, so the whole eye slides and tilts toward the nose
  const cc = spec.style === 'human' ? 0 : (st.cross ?? 0);
  const inward = spec.side === 'l' ? 1 : -1;
  const wrap = (inner: string) => {
    let out = st.scale !== 1 ? `<g transform="translate(${cx} ${cy}) scale(${st.scale}) translate(${-cx} ${-cy})">${inner}</g>` : inner;
    if (cc > 0.001) out = `<g transform="translate(${n(inward * rx * 0.85 * cc)} ${n(ry * 0.45 * cc)}) rotate(${n(inward * 16 * cc)} ${cx} ${cy}) translate(${cx} ${cy}) scale(${n(1 - 0.18 * cc)} ${n(1 - 0.08 * cc)}) translate(${-cx} ${-cy})">${out}</g>`;
    return out;
  };

  if (st.happy && !st.closed) {
    // laughing eye: an upward arc (^)
    const w = rx * 0.9;
    const yy = cy + ry * 0.2;
    return wrap(
      `<path d="M${n(cx - w)} ${n(yy)} Q${cx} ${n(cy - ry * 0.65)} ${n(cx + w)} ${n(yy)}" fill="none" stroke="${outline.color}" stroke-width="${ow + 1}" stroke-linecap="round"/>`
    );
  }
  if (st.closed || st.lid >= 0.98) {
    // closed eye: a soft downward arc (reads as calm / blinking)
    const w = rx * 0.95;
    const yy = cy + ry * 0.15;
    return wrap(
      `<path d="M${n(cx - w)} ${n(yy)} Q${cx} ${n(yy + ry * 0.45)} ${n(cx + w)} ${n(yy)}" fill="none" stroke="${outline.color}" stroke-width="${ow}" stroke-linecap="round"/>`
    );
  }

  const lidY = cy - ry + 2 * ry * st.lid;
  const clip = `<clipPath id="${clipId}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>`;
  let body = '';
  if (spec.style === 'human') {
    const c = st.cross ?? 0;
    const lx = (st.look[0] * (1 - c) + (spec.side === 'l' ? 1 : -1) * c) * rx * 0.3;
    const ly = (st.look[1] * (1 - c) + 0.5 * c) * ry * 0.22;
    const iris = spec.iris!;
    const pupil = spec.pupil!;
        body =
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#FFFFFF" stroke="none"/>` +
      `<g stroke="none" transform="translate(${n(lx)} ${n(ly)})">` +
      `<ellipse cx="${cx}" cy="${n(cy + iris.dy)}" rx="${iris.rx}" ry="${iris.ry}" fill="${iris.color}"/>` +
      `<ellipse cx="${cx}" cy="${n(cy + pupil.dy)}" rx="${pupil.rx}" ry="${pupil.ry}" fill="${pupil.color}"/>` +
      `<circle cx="${n(cx + iris.rx * 0.38)}" cy="${n(cy + iris.dy - iris.ry * 0.45)}" r="${n(iris.rx * 0.36)}" fill="#FFFFFF"/>` +
      `<circle cx="${n(cx - iris.rx * 0.33)}" cy="${n(cy + iris.dy + iris.ry * 0.5)}" r="${n(iris.rx * 0.17)}" fill="#FFFFFF"/>` +
      `</g>`;
  } else {
    // coal eye: solid dark oval with a highlight; the whole coal shifts with gaze
    const lx = st.look[0] * 3 * (1 - cc);
    const ly = st.look[1] * 3 * (1 - cc);
    // highlight moves to the inner side as the eyes cross
    const hx = rx * 0.36 * (spec.side === 'r' ? 1 - 2 * cc : 1);
    const hy = -ry * 0.38 * (1 - 1.6 * cc); // and down, toward the nose
    body =
      `<g stroke="none" transform="translate(${n(lx)} ${n(ly)})">` +
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${outline.color}"/>` +
      `<circle cx="${n(cx + hx)}" cy="${n(cy + hy)}" r="${n(rx * 0.36)}" fill="#FFFFFF"/>` +
      `</g>`;
  }
  let lid = '';
  if (st.lid > 0.01) {
    lid = `<rect x="${cx - rx - 2}" y="${cy - ry - 2}" width="${2 * rx + 4}" height="${n(lidY - (cy - ry) + 2)}" fill="${spec.lid}" stroke="none"/>`;
  }
  let lidLine = '';
  if (st.lid > 0.01) {
    const t = (lidY - cy) / ry;
    const half = rx * Math.sqrt(Math.max(0, 1 - t * t));
    lidLine = `<path d="M${n(cx - half)} ${n(lidY)} L${n(cx + half)} ${n(lidY)}" stroke="${outline.color}" stroke-width="${ow}" stroke-linecap="round"/>`;
  }
  const ring =
    spec.style === 'human'
      ? `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${outline.color}" stroke-width="${ow}"/>`
      : '';
  return wrap(`<defs>${clip}</defs><g clip-path="url(#${clipId})">${body}${lid}</g>${lidLine}${ring}`);
}

/** Resolve shapes a character can't make. */
export function resolveMouth(spec: MouthSpec, shape: MouthShape): MouthShape {
  return spec.fallback?.[shape] ?? shape;
}

export function renderMouth(spec: MouthSpec, shape: MouthShape, outline: { color: string; width: number }): string {
  shape = resolveMouth(spec, shape);
  if (spec.custom?.[shape]) return spec.custom[shape]!;
  const [cx, cy] = spec.c;
  const w = spec.w;
  const o = outline.color;
  const sw = Math.max(4, outline.width - 1);
  const stroke = `stroke="${o}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
  const tongue = (y: number, tw: number) =>
    `<path d="M${n(cx - tw)} ${n(y)} Q${cx} ${n(y - tw * 0.6)} ${n(cx + tw)} ${n(y)} Q${cx} ${n(y + tw * 0.45)} ${n(cx - tw)} ${n(y)}Z" fill="${spec.tongue}" stroke="none"/>`;
  switch (shape) {
    case 'rest':
      return `<path d="M${n(cx - w * 0.45)} ${cy} Q${cx} ${n(cy + w * 0.32)} ${n(cx + w * 0.45)} ${cy}" fill="none" ${stroke}/>`;
    case 'mbp':
      return `<path d="M${n(cx - w * 0.36)} ${n(cy + 4)} Q${cx} ${n(cy + w * 0.14)} ${n(cx + w * 0.36)} ${n(cy + 4)}" fill="none" stroke="${o}" stroke-width="${sw + 2}" stroke-linecap="round"/>`;
    case 'a':
      return `<g ${stroke}><path d="M${n(cx - w * 0.45)} ${cy} Q${cx} ${n(cy + w * 1.05)} ${n(cx + w * 0.45)} ${cy}Z" fill="${spec.fill}"/></g>${tongue(cy + w * 0.4, w * 0.2)}`;
    case 'e':
      return `<g ${stroke}><path d="M${n(cx - w * 0.5)} ${n(cy + 2)} Q${cx} ${n(cy - w * 0.08)} ${n(cx + w * 0.5)} ${n(cy + 2)} Q${cx} ${n(cy + w * 0.62)} ${n(cx - w * 0.5)} ${n(cy + 2)}Z" fill="${spec.fill}"/></g>`;
    case 'o':
      return `<ellipse cx="${cx}" cy="${n(cy + w * 0.22)}" rx="${n(w * 0.24)}" ry="${n(w * 0.3)}" fill="${spec.fill}" ${stroke}/>`;
    case 'u':
      return `<ellipse cx="${cx}" cy="${n(cy + w * 0.14)}" rx="${n(w * 0.13)}" ry="${n(w * 0.16)}" fill="${spec.fill}" ${stroke}/>`;
    case 'smile':
      return `<g ${stroke}><path d="M${n(cx - w * 0.52)} ${cy} Q${cx} ${n(cy + w * 1.2)} ${n(cx + w * 0.52)} ${cy}Z" fill="${spec.fill}"/></g>${tongue(cy + w * 0.42, w * 0.24)}`;
    case 'sad':
      return `<path d="M${n(cx - w * 0.36)} ${n(cy + w * 0.32)} Q${cx} ${n(cy - w * 0.06)} ${n(cx + w * 0.36)} ${n(cy + w * 0.32)}" fill="none" ${stroke}/>`;
    case 'surprised':
      return `<ellipse cx="${cx}" cy="${n(cy + w * 0.3)}" rx="${n(w * 0.27)}" ry="${n(w * 0.36)}" fill="${spec.fill}" ${stroke}/>`;
    case 'thinking':
      return `<path d="M${n(cx - w * 0.36)} ${n(cy + w * 0.16)} Q${n(cx - w * 0.14)} ${n(cy + w * 0.02)} ${n(cx + w * 0.04)} ${n(cy + w * 0.14)} T${n(cx + w * 0.4)} ${n(cy + w * 0.06)}" fill="none" ${stroke}/>`;
  }
}
