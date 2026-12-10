// Kartan: the picture-book map of the kingdom as a place a scene can cut to (docs/world-design.md §1 rule 6: travel
// can show the map). It is the very map in design/world/maps/2-kingdom.svg (via src/backgrounds/map-kingdom.ts), the
// same one that hangs in Arbetsrummet and Biblioteket and that the children's site shows, here close up on the
// capital and Bygden: Hamnstaden with the castle at the top left, the road down over the river to Storgården, and
// Väderkvarnen on its ridge. Props on it (a route of dots, a ring round a place, the little sled) are placed with
// mapToStage(), so a script can follow the real map.
import type { Background } from './index';
import { KINGDOM_MAP } from './map-kingdom';

/** Which part of the map fills the screen: its centre (map units) and how many design px one map unit is. */
export const MAP_VIEW = { cx: 560, cy: 470, scale: 3 };

/** A map point (map units, as in world.json) → where a prop resting at (0, 0) goes on stage: { x, height }. */
export function mapToStage(mx: number, my: number): { x: number; height: number } {
  const px = 960 + MAP_VIEW.scale * (mx - MAP_VIEW.cx);
  const py = 540 + MAP_VIEW.scale * (my - MAP_VIEW.cy);
  return { x: px / 1920, height: (0.9 * 1080 - py) / 1080 };
}

function kingdomMapPlace(id: string, name: string): Background {
  const { cx, cy, scale } = MAP_VIEW;
  return {
    id,
    name,
    ground: 0.9,
    width: 1,
    magicLight: 0.5,
    layers: [
      {
        depth: 0,
        draw: () =>
          `<rect x="-400" y="-400" width="2720" height="1880" fill="#A9DCF2"/>` +
          `<g transform="translate(960 540) scale(${scale}) translate(${-cx} ${-cy})">${KINGDOM_MAP}</g>`,
      },
    ],
  };
}

export const MAPS: Background[] = [kingdomMapPlace('kartan', 'Kartan över riket')];
