// Places (backgrounds). Each place is a stack of layers at different depths so the
// camera can move with parallax: far layers move less, foreground layers more.
// Layers draw in a 1920×1080 design space; wide places extend to the right.
import { PLACES } from './places';

export interface Layer {
  /** 0 = infinitely far (doesn't move), 1 = the characters' plane, >1 = in front of the characters. */
  depth: number;
  /** Drawn in front of the characters (foreground framing, front snowfall). */
  front?: boolean;
  /** `span` = how wide (design px) this layer must be drawn to cover every camera position. */
  draw: (t: number, span: number) => string;
}

export interface Background {
  id: string;
  name: string; // Swedish display name
  /** Ground line as a fraction of the stage height (where feet stand). */
  ground: number;
  /** Optional terrain: ground height (fraction of height) at stage x (in screen widths). */
  groundAt?: (x: number) => number;
  /** Stage width in screen widths (wider places let the camera pan). Default 1. */
  width?: number;
  /** How strongly magic light shows here (night 1, bright day lower, so it doesn't haze out). */
  magicLight?: number;
  layers: Layer[];
}

export interface CameraView {
  zoom: number;
  cx: number;
  cy: number;
}

export const BACKGROUNDS: Record<string, Background> = Object.fromEntries(PLACES.map((p) => [p.id, p]));

export const stageWidth = (bg: Background) => bg.width ?? 1;
export const groundAt = (bg: Background, x: number) => bg.groundAt?.(x) ?? bg.ground;

/** Render the back or front layers of a place through the camera, each with its own parallax. */
export function renderLayers(bg: Background, t: number, W: number, H: number, cam: CameraView, which: 'back' | 'front'): string {
  const width = stageWidth(bg);
  let out = '';
  for (const layer of bg.layers) {
    if (!!layer.front !== (which === 'front')) continue;
    const d = layer.depth;
    const z = 1 + (cam.zoom - 1) * d;
    const cx = W / 2 + (cam.cx - W / 2) * d;
    const cy = H / 2 + (cam.cy - H / 2) * d;
    const span = 1920 * (1 + (width - 1) * Math.max(0, d)) + 400;
    const tf = `translate(${(W / 2).toFixed(1)} ${(H / 2).toFixed(1)}) scale(${z.toFixed(4)}) translate(${(-cx).toFixed(1)} ${(-cy).toFixed(1)}) scale(${(W / 1920).toFixed(5)} ${(H / 1080).toFixed(5)})`;
    out += `<g transform="${tf}">${layer.draw(t, span)}</g>`;
  }
  return out;
}

/** The whole place without camera movement (sheets, tests). */
export function renderFlat(bg: Background, t: number, W: number, H: number): string {
  const cam = { zoom: 1, cx: W / 2, cy: H / 2 };
  return renderLayers(bg, t, W, H, cam, 'back') + renderLayers(bg, t, W, H, cam, 'front');
}
