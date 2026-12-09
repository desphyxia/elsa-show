// Browser entry for the children's site (bundled by tools/build-site.ts): draws a place live,
// with the camera at any point across a wide place, exactly as the show's renderer does.
import { BACKGROUNDS, groundAt, layerTransform, renderLayers, stageWidth } from '../../src/backgrounds/index';

const W = 1920, H = 1080;

/** How many screen widths the place spans (1 = no panning). */
export const width = (id: string): number => (BACKGROUNDS[id] ? stageWidth(BACKGROUNDS[id]) : 1);
export const has = (id: string): boolean => !!BACKGROUNDS[id];

/** The place at time t (seconds), the camera centred at design x `cx` (960 = the left end). */
export function render(id: string, t: number, cx: number): string {
  const bg = BACKGROUNDS[id];
  if (!bg) return '';
  // A place that reaches above the screen (a long hill): the camera follows the ground up and down.
  const cy = bg.top ? H / 2 + (groundAt(bg, cx / W) - bg.ground) * H : H / 2;
  const cam = { zoom: 1, cx, cy };
  const objects = [...(bg.objects ?? [])].sort((a, b) => b.z - a.z)
    .map((o) => `<g transform="${layerTransform(o.depth, W, H, cam)}">${o.draw(t)}</g>`).join('');
  return renderLayers(bg, t, W, H, cam, 'back') + objects + renderLayers(bg, t, W, H, cam, 'front');
}

/** A still picture of the whole place, as a standalone SVG document (for thumbnails). */
export const still = (id: string): string =>
  BACKGROUNDS[id] ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="480" height="270">${render(id, 3.3, W / 2)}</svg>` : '';
