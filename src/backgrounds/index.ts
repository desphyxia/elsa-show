// Places (backgrounds). Each place is a stack of layers at different depths so the
// camera can move with parallax: far layers move less, foreground layers more.
// Layers draw in a 1920×1080 design space; wide places extend to the right.
import { PLACES } from './places';
import { CASTLE_ROOMS } from './places-castle';
import { CELLAR } from './places-cellar';
import { GROUNDS } from './places-grounds';
import { TOWN } from './places-town';
import { LAND } from './places-land';
import { WORLD } from './places-world';
import { MAPS } from './map';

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
  /**
   * How far the place reaches up above the screen, in screen heights (a long hill whose top is high up):
   * the camera rises and sinks to keep everyone in the picture. Default 0.
   */
  top?: number;
  /** Stage width in screen widths (wider places let the camera pan). Default 1. */
  width?: number;
  /** How strongly magic light shows here (night 1, bright day lower, so it doesn't haze out). */
  magicLight?: number;
  layers: Layer[];
  /**
   * Depth into the place: characters and props have a depth z from 0 (the front, on the ground line)
   * to 1 (the back: by the back wall, or as far in as one can walk outdoors). Further in is higher up
   * in the picture, smaller, and moves with the parallax of the back.
   */
  floor?: Floor;
  /** Furniture and other things drawn among the characters, in depth order (e.g. a bed's quilt over whoever lies in it). */
  objects?: DepthObject[];
  /** Things one can stand, sit or lie on (`on` in the script): a bed, a bench, a sofa. */
  surfaces?: Record<string, Surface>;
}

export interface Floor {
  /** Where feet stand at depth 1 (fraction of the stage height). */
  back: number;
  /** How big a character is at depth 1 (1 = as big as at the front). */
  scale: number;
  /** Parallax at depth 1 (the depth of the layer the back wall is drawn in). */
  parallax: number;
}

export interface DepthObject {
  /** Where it stands in depth: drawn over characters further in, under those in front of it. */
  z: number;
  /** Parallax depth of the layer it belongs to (as a Layer's depth). */
  depth: number;
  /** Drawn in the 1920×1080 design space. */
  draw: (t: number) => string;
}

export interface Surface {
  /** Where it is (design px of its layer, left to right). */
  x0: number;
  x1: number;
  /** Its top (design px). */
  y: number;
}

/** Outdoors and in places without a back wall: a gentle default depth. */
const DEFAULT_FLOOR = (bg: Background): Floor => ({ back: bg.ground - 0.095, scale: 0.7, parallax: 1 });

/** Ground line, size and parallax at depth z (0 = front, 1 = back). */
export function depthAt(bg: Background, z: number): { dy: number; scale: number; parallax: number } {
  if (!z) return { dy: 0, scale: 1, parallax: 1 };
  const fl = bg.floor ?? DEFAULT_FLOOR(bg);
  return { dy: (fl.back - bg.ground) * z, scale: 1 + (fl.scale - 1) * z, parallax: 1 + (fl.parallax - 1) * z };
}

export interface CameraView {
  zoom: number;
  cx: number;
  cy: number;
}

export const BACKGROUNDS: Record<string, Background> = Object.fromEntries([...PLACES, ...CASTLE_ROOMS, ...CELLAR, ...GROUNDS, ...TOWN, ...LAND, ...WORLD, ...MAPS].map((p) => [p.id, p]));

export const stageWidth = (bg: Background) => bg.width ?? 1;
export const stageTop = (bg: Background) => bg.top ?? 0;
export const groundAt = (bg: Background, x: number) => bg.groundAt?.(x) ?? bg.ground;

/** A layer's transform for a parallax depth d, through the camera. */
export function layerTransform(d: number, W: number, H: number, cam: CameraView): string {
  const z = 1 + (cam.zoom - 1) * d;
  const cx = W / 2 + (cam.cx - W / 2) * d;
  const cy = H / 2 + (cam.cy - H / 2) * d;
  return `translate(${(W / 2).toFixed(1)} ${(H / 2).toFixed(1)}) scale(${z.toFixed(4)}) translate(${(-cx).toFixed(1)} ${(-cy).toFixed(1)}) scale(${(W / 1920).toFixed(5)} ${(H / 1080).toFixed(5)})`;
}

/** Render the back or front layers of a place through the camera, each with its own parallax. */
export function renderLayers(bg: Background, t: number, W: number, H: number, cam: CameraView, which: 'back' | 'front'): string {
  const width = stageWidth(bg);
  let out = '';
  for (const layer of bg.layers) {
    if (!!layer.front !== (which === 'front')) continue;
    const d = layer.depth;
    const span = 1920 * (1 + (width - 1) * Math.max(0, d)) + 400;
    out += `<g transform="${layerTransform(d, W, H, cam)}">${layer.draw(t, span)}</g>`;
  }
  return out;
}

/** The whole place without camera movement (sheets, tests). */
export function renderFlat(bg: Background, t: number, W: number, H: number): string {
  const cam = { zoom: 1, cx: W / 2, cy: H / 2 };
  const objects = [...(bg.objects ?? [])].sort((a, b) => b.z - a.z).map((o) => `<g transform="${layerTransform(o.depth, W, H, cam)}">${o.draw(t)}</g>`).join('');
  return renderLayers(bg, t, W, H, cam, 'back') + objects + renderLayers(bg, t, W, H, cam, 'front');
}
