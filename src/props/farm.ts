// Props for episode 4 ("Vad ser du, Anna?"): what Anna sees through her telescope by day (rule 8: the far places
// are drawn by the very functions that draw them up close: the clock tower by clockTower(), Storgården by its own
// place, haystack and all, with Stjärna on top drawn by her rig), the dots and ring for the picture-book map
// (src/backgrounds/map.ts), and the things that go home to Kristoffer: Stina's honey, the mug of warm milk, the
// towel Elsa cools, and Sven's wisp of hay.
import { BACKGROUNDS, renderFlat } from '../backgrounds';
import { DAY } from '../backgrounds/kit';
import { clockTower, townFar } from '../backgrounds/places';
import { HAYSTACK } from '../backgrounds/places';
import { CHARACTERS } from '../characters';
import { expressionState, renderCharacter } from '../rig/render';
import { CHRISTMAS_PROPS } from './christmas';
import type { Prop } from './index';

const O = 'stroke="#2B2D5C" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const D = 'stroke="#2B2D5C" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

/**
 * The view through the eyepiece by day: the room goes dark round a round window with the far place in it (like
 * the planet views of episode 3). `inner` is drawn in a circle of radius R round (0, 0). Put it in front of everything
 * at the middle of the screen: x 0.5 (on a one-screen place), height 0.4, scale 5, layer front, camera wide.
 */
function scopeView(id: string, inner: string, R = 72, sky = '#CDEBFA'): string {
  return (
    `<defs><clipPath id="scope-${id}"><circle cx="0" cy="0" r="${R}"/></clipPath></defs>` +
    `<path fill-rule="evenodd" d="M-320 -320 H320 V320 H-320Z M${R} 0 A${R} ${R} 0 1 0 ${-R} 0 A${R} ${R} 0 1 0 ${R} 0Z" fill="#2B2D5C"/>` +
    `<circle cx="0" cy="0" r="${R}" fill="${sky}"/>` +
    `<g clip-path="url(#scope-${id})">${inner}</g>` +
    `<circle cx="0" cy="0" r="${R}" fill="none" stroke="#2B2D5C" stroke-width="5"/><circle cx="0" cy="0" r="${R + 4}" fill="none" stroke="#5C6E95" stroke-width="3"/>`
  );
}

/** A piece of a place (design px) scaled into the eyepiece, centred on (cx, cy). */
const zoomIn = (svg: string, cx: number, cy: number, s: number) => `<g transform="scale(${s}) translate(${-cx} ${-cy})">${svg}</g>`;

// ---------------------------------------------------------------- the clock tower across the town
/** The clock tower over the town's roofs, at nine o'clock (the short hand at nine, the long hand at twelve). */
const NINE = (3 * Math.PI) / 2 / 0.02; // clockTower() turns its short hand by t × 0.02
const clockScene = (() => {
  let o = `<rect x="-200" y="-200" width="2400" height="1600" fill="#CDEBFA"/>`;
  o += `<path d="M0 760 Q500 680 1000 720 Q1500 760 2000 700 V1400 H0Z" fill="#FFFFFF" stroke="#8FA8CF" stroke-width="3"/>`;
  o += clockTower(DAY, NINE, 1000, 1000, 1);
  [700, 820, 1180, 1300, 600, 1400].forEach((x, i) => (o += townFar(DAY, x, 1010 + (i > 3 ? 20 : 0), 0.8, i + 1)));
  return o;
})();
const clockView = zoomIn(clockScene, 1000, 560, 0.15);

// ---------------------------------------------------------------- Storgården far away
/** Storgården drawn by its own place (renderFlat). By day close on the haystack with Stjärna standing on top; in the
 * evening on the farmhouse with its lit windows, and Stjärna beside her mother Getrud on the woodpile. */
function farmScene(night: boolean): string {
  const bg = BACKGROUNDS[night ? 'storgarden-night' : 'storgarden'];
  const kid = CHARACTERS.stjarna;
  // at her size on stage (frame units × sceneScale × 1.6 → design px)
  const [x, y, z] = night ? [1660, 872, 0] : [(HAYSTACK.x0 + HAYSTACK.x1) / 2, HAYSTACK.top + 8, HAYSTACK.z];
  const k = kid.sceneScale * 1.6 * (1 - 0.3 * z);
  const kidSvg =
    `<g transform="translate(${x} ${y}) scale(${k.toFixed(3)}) translate(${-kid.size[0] / 2} ${-kid.ground})">` +
    `<g stroke="${kid.outline.color}" stroke-width="${kid.outline.width}" stroke-linejoin="round" stroke-linecap="round">${renderCharacter(kid, expressionState(kid, night ? 'somnig' : 'glad'), 'scopekid' + (night ? 'n' : ''))}</g></g>`;
  return renderFlat(bg, 3, 1920, 1080) + kidSvg;
}
const farmView = (night: boolean) => (night ? zoomIn(farmScene(true), 1960, 660, 0.15) : zoomIn(farmScene(false), 1250, 640, 0.15));

// ---------------------------------------------------------------- the picture-book map: a route dot, a ring, the sled
const mapDot = `<circle cx="0" cy="0" r="8" fill="#D9577A" stroke="#2B2D5C" stroke-width="3"/>`;
const mapRing = `<circle cx="0" cy="0" r="100" fill="none" stroke="#FFFFFF" stroke-width="16"/><circle cx="0" cy="0" r="100" fill="none" stroke="#F2C14E" stroke-width="9" stroke-dasharray="26 14"/><circle cx="0" cy="0" r="109" fill="none" stroke="#2B2D5C" stroke-width="3"/>`;
/** The long red sled with seven seats, tiny, and Sven pulling it (seen from the side, going right). */
const mapSled =
  `<g ${D}><path d="M-60 0 H34 Q50 0 50 -12" fill="none" stroke-width="5"/><rect x="-58" y="-18" width="88" height="14" rx="5" fill="#C8453C"/>` +
  `<path d="M-50 -18 v-8 M-30 -18 v-8 M-10 -18 v-8 M10 -18 v-8" stroke="#F2C14E" stroke-width="4"/>` +
  `<path d="M30 -12 L58 -18" fill="none"/>` +
  `<ellipse cx="74" cy="-26" rx="20" ry="12" fill="#A0704A"/><circle cx="92" cy="-40" r="10" fill="#A0704A"/><path d="M60 -16 v14 M84 -16 v14" stroke-width="5"/>` +
  `<path d="M88 -48 l-6 -12 M96 -48 l6 -12" fill="none" stroke="#E3CFA6" stroke-width="4"/></g>`;

// ---------------------------------------------------------------- things to take home to Kristoffer
/** Stina's jar of honey: golden, with a checked cloth cover tied with string and a little label with a bee. */
const honeyJar =
  `<g ${O}><path d="M-30 0 Q-36 -30 -30 -56 H30 Q36 -30 30 0Z" fill="#F2C14E"/></g>` +
  `<path d="M-22 -10 Q-26 -30 -22 -48" fill="none" stroke="#FFF4E0" stroke-width="5" stroke-linecap="round" opacity="0.7"/>` +
  `<g ${D}><path d="M-38 -56 Q0 -66 38 -56 L32 -70 Q0 -78 -32 -70Z" fill="#C8453C"/><path d="M-30 -60 H30" stroke="#FFF4E0" stroke-width="3"/><path d="M-36 -56 Q0 -50 36 -56" fill="none" stroke="#8A5A3B" stroke-width="3"/>` +
  `<rect x="-16" y="-38" width="32" height="20" rx="4" fill="#FFF4E0"/><ellipse cx="0" cy="-28" rx="6" ry="4" fill="#F2C14E"/><path d="M-3 -31 v6 M3 -31 v6" stroke-width="1.5"/></g>`;
/** A big mug of warm milk with honey, steaming. */
const mugMilk =
  `<path d="M-12 -60 q-8 -12 0 -24 q8 -12 0 -24 M10 -60 q-8 -12 0 -24 q8 -12 0 -24" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.8"/>` +
  `<g ${O}><path d="M28 -40 q20 0 20 16 q0 16 -20 16" fill="none"/><rect x="-28" y="-52" width="56" height="52" rx="12" fill="#5FA8D6"/><ellipse cx="0" cy="-52" rx="26" ry="7" fill="#FFF4E0"/></g>` +
  `<path d="M-16 -30 l6 -6 l6 6 l6 -6 l6 6 l6 -6" fill="none" stroke="#FFF4E0" stroke-width="3" stroke-linecap="round"/>`;
/** A folded towel, white with a red stripe; the frosty one glitters with Elsa's frost. */
const towel = (frost: boolean) =>
  `<g ${O}><rect x="-50" y="-18" width="100" height="18" rx="8" fill="#FFFFFF"/></g>` +
  `<path d="M-40 -9 H40" stroke="#C8453C" stroke-width="4"/>` +
  (frost ? `<g fill="#BFE6F7" stroke="none"><circle cx="-30" cy="-14" r="3"/><circle cx="-6" cy="-6" r="2.5"/><circle cx="18" cy="-13" r="3"/><circle cx="36" cy="-5" r="2"/></g><path d="M-20 -24 l4 -8 l4 8 M14 -26 l3 -6 l3 6" fill="none" stroke="#9BD9F7" stroke-width="3" stroke-linecap="round"/>` : '');
/** A wisp of hay (Sven's present: carried in his mouth). */
const hayTuft =
  `<path d="M-40 0 Q-10 -14 30 -6 M-36 -6 Q0 -20 40 -16 M-30 4 Q4 -4 36 4 M-20 -12 Q10 -30 34 -30" fill="none" stroke="#2B2D5C" stroke-width="9" stroke-linecap="round"/>` +
  `<path d="M-40 0 Q-10 -14 30 -6 M-36 -6 Q0 -20 40 -16 M-30 4 Q4 -4 36 4 M-20 -12 Q10 -30 34 -30" fill="none" stroke="#F6C945" stroke-width="5" stroke-linecap="round"/>`;

export const FARM_PROPS: Record<string, Prop> = {
  'scope-view-clock': { id: 'scope-view-clock', name: 'klocktornet i kikaren (klockan nio)', svg: scopeView('clock', clockView), view: true },
  'scope-view-clock-upside': { id: 'scope-view-clock-upside', name: 'klocktornet upp och ner i kikaren', svg: scopeView('clock-up', `<g transform="rotate(180)">${clockView}</g>`), view: true },
  'scope-view-tiny': {
    id: 'scope-view-tiny',
    name: 'kikaren åt fel håll: allt jättelitet',
    svg: scopeView('tiny', zoomIn(clockScene, 1000, 600, 0.03), 22),
    view: true,
  },
  'scope-view-farm': { id: 'scope-view-farm', name: 'Storgården långt bort i kikaren, med killingen på höstacken', svg: scopeView('farm', farmView(false)), view: true },
  'scope-view-farm-night': { id: 'scope-view-farm-night', name: 'Storgården på kvällen i kikaren', svg: scopeView('farm-n', farmView(true), 72, '#1E2A5C'), view: true },
  'map-dot': { id: 'map-dot', name: 'prick på kartan', svg: mapDot },
  'map-ring': { id: 'map-ring', name: 'ring runt en plats på kartan', svg: mapRing },
  'map-sled': { id: 'map-sled', name: 'pulkan och Sven på kartan', svg: mapSled },
  'honey-jar': { id: 'honey-jar', name: 'Stinas honungsburk', svg: honeyJar },
  'mug-milk': { id: 'mug-milk', name: 'mugg med varm mjölk och honung', svg: mugMilk },
  towel: { id: 'towel', name: 'handduk', svg: towel(false) },
  'towel-frost': { id: 'towel-frost', name: 'handduk med frost', svg: towel(true) },
  'hay-tuft': { id: 'hay-tuft', name: 'tuss med hö', svg: hayTuft },
  // the sled for seven turned round, for going home to the left (rule 5: home is right to left)
  'new-sled-home': { id: 'new-sled-home', name: 'ny pulka för sju, åt vänster', svg: `<g transform="scale(-1 1)">${CHRISTMAS_PROPS['new-sled'].svg}</g>` },
};
