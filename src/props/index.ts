// Props (rekvisita), drawn in the style guide's style (§11): navy outline, round shapes,
// one flat shade tone, palette colours. Units match the character frames, so a carrot
// can sit in Sven's mouth at the right size. Pivot = (0, 0) = where the prop rests.
export interface Prop {
  id: string;
  name: string; // Swedish
  svg: string;
  /**
   * A view of a place seen from far off (in Anna's telescope): drawn by the place's own code (world-design rule 8),
   * so it keeps the place's palette, clip paths and size, and the prop style check (for things one holds) skips it.
   */
  view?: boolean;
}

const O = 'stroke="#2B2D5C" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';

const carrot = (len = 64, w = 15): string =>
  `<g ${O}><path d="M0 ${-w / 2} Q${len * 0.5} ${-w / 2.4} ${len} 0 Q${len * 0.5} ${w / 2.4} 0 ${w / 2}Z" fill="#F28C38"/>` +
  `<path d="M${len * 0.3} ${-w / 3} l2 ${w / 2.2} M${len * 0.55} ${-w / 4} l2 ${w / 3}" stroke="#D86E22" stroke-width="3" fill="none"/>` +
  `<path d="M0 0 Q-16 -18 -24 -10 M0 0 Q-20 -2 -26 8 M0 0 Q-12 12 -20 20" stroke="#5E9B5A" stroke-width="7" fill="none"/></g>`;

import { BIRTHDAY_PROPS } from './birthday';
import { CHRISTMAS_PROPS } from './christmas';
import { FARM_PROPS } from './farm';
import { GENERATED_PROPS } from './generated';

const BUILTIN: Record<string, Prop> = {
  carrot: { id: 'carrot', name: 'morot', svg: carrot() },
  'christmas-carrot': {
    id: 'christmas-carrot',
    name: 'julmorot',
    svg: carrot(92, 22) + `<g ${O}><path d="M14 -14 q-14 -16 -4 -20 q10 -2 6 18 q10 -18 18 -10 q4 12 -18 12Z" fill="#D9405A"/><circle cx="16" cy="-12" r="5" fill="#F2C14E"/></g>`,
  },
  'carrot-basket': {
    id: 'carrot-basket',
    name: 'morotskorg',
    svg:
      `<g transform="translate(-40 -118) rotate(-70)">${carrot()}</g><g transform="translate(-6 -126) rotate(-95)">${carrot()}</g><g transform="translate(30 -118) rotate(-115)">${carrot()}</g>` +
      `<g ${O}><path d="M-90 -100 Q-92 -20 -60 0 H60 Q92 -20 90 -100Z" fill="#C99A6B"/>` +
      `<path d="M-84 -70 H84 M-86 -40 H86 M-74 -12 H74" stroke="#9C7148" stroke-width="5" fill="none"/>` +
      `<path d="M-50 -100 V0 M0 -100 V0 M50 -100 V0" stroke="#9C7148" stroke-width="4" fill="none" opacity="0.7"/>` +
      `<ellipse cx="0" cy="-100" rx="94" ry="16" fill="#B5845A"/><path d="M-80 -104 Q-40 -116 0 -110 Q40 -116 80 -104 Q40 -96 0 -98 Q-40 -96 -80 -104Z" fill="#FFFFFF" stroke="none"/></g>`,
  },
  'pine-cone': {
    id: 'pine-cone',
    name: 'kotte',
    svg: `<g ${O}><ellipse cx="0" cy="-30" rx="20" ry="30" fill="#A8774F"/><path d="M-16 -42 Q0 -34 16 -42 M-19 -26 Q0 -18 19 -26 M-16 -10 Q0 -4 16 -10" stroke="#7A5236" stroke-width="4" fill="none"/></g>`,
  },
  mitten: {
    id: 'mitten',
    name: 'vante',
    svg: `<g ${O}><path d="M-22 0 V-46 Q-22 -70 0 -70 Q22 -70 22 -46 V0Z" fill="#D9577A"/><path d="M22 -38 Q36 -40 34 -26 Q30 -16 22 -18Z" fill="#D9577A"/><rect x="-26" y="-6" width="52" height="14" rx="5" fill="#FFF4E0"/><path d="M-12 -40 l6 6 l6 -6 l6 6" stroke="#FFF4E0" stroke-width="4" fill="none"/></g>`,
  },
  hat: {
    id: 'hat',
    name: 'mössa',
    svg: `<g ${O}><path d="M-60 0 Q-62 -64 0 -70 Q62 -64 60 0Z" fill="#5C8C9A"/><rect x="-66" y="-14" width="132" height="22" rx="9" fill="#EADBBE"/><path d="M-30 -40 l10 10 l10 -10 l10 10 l10 -10 l10 10" stroke="#EADBBE" stroke-width="4" fill="none"/><circle cx="0" cy="-74" r="16" fill="#EADBBE"/></g>`,
  },
  sled: {
    id: 'sled',
    name: 'kälke',
    svg: `<g ${O}><path d="M-130 0 H110 Q150 0 150 -30 Q150 -48 136 -48" fill="none" stroke-width="12" stroke="#2B2D5C"/><path d="M-130 0 H110 Q150 0 150 -30 Q150 -48 136 -48" fill="none" stroke-width="6" stroke="#B5845A"/><rect x="-120" y="-56" width="230" height="22" rx="8" fill="#D0614F"/><path d="M-90 -34 V-4 M70 -34 V-4" stroke-width="10"/><path d="M-90 -34 V-4 M70 -34 V-4" stroke="#B5845A" stroke-width="5"/></g>`,
  },
  lantern: {
    id: 'lantern',
    name: 'lykta',
    svg: `<circle cx="0" cy="-40" r="60" fill="#F6C945" opacity="0.25"/><g ${O}><rect x="-18" y="-60" width="36" height="52" rx="8" fill="#F6C945"/><path d="M-18 -60 h36 l-6 -14 h-24Z" fill="#6E5A50"/><path d="M-10 -74 Q0 -92 10 -74" fill="none"/><rect x="-22" y="-10" width="44" height="10" rx="4" fill="#6E5A50"/></g>`,
  },
  cocoa: {
    id: 'cocoa',
    name: 'kakao',
    svg: `<g ${O}><rect x="-24" y="-48" width="48" height="48" rx="10" fill="#D9577A"/><path d="M24 -36 q18 0 18 14 q0 14 -18 14" fill="none"/><ellipse cx="0" cy="-48" rx="22" ry="6" fill="#8A5A3B"/><path d="M-26 -30 H26" stroke="#FFF4E0" stroke-width="5"/></g><path d="M-8 -62 q-8 -12 0 -24 M8 -62 q-8 -12 0 -24" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.8"/>`,
  },
  'hare-snowman': {
    id: 'hare-snowman',
    name: 'harungarnas snögubbe',
    svg:
      `<g ${O}><path d="M-46 -84 L-80 -112 M-74 -106 L-84 -96 M46 -84 L80 -112 M74 -106 L86 -100" stroke-width="10" fill="none"/><path d="M-46 -84 L-80 -112 M-74 -106 L-84 -96 M46 -84 L80 -112 M74 -106 L86 -100" stroke="#8B5E3C" stroke-width="4" fill="none"/>` +
      `<circle cx="0" cy="-40" r="44" fill="#FFFFFF"/><circle cx="0" cy="-110" r="34" fill="#FFFFFF"/><circle cx="0" cy="-166" r="30" fill="#FFFFFF"/>` +
      `<circle cx="-10" cy="-172" r="4.5" fill="#2B2D5C" stroke="none"/><circle cx="10" cy="-172" r="4.5" fill="#2B2D5C" stroke="none"/>` +
      `<path d="M-10 -152 Q0 -146 10 -152" fill="none" stroke-width="4"/><circle cx="0" cy="-112" r="4" fill="#2B2D5C" stroke="none"/><circle cx="0" cy="-96" r="4" fill="#2B2D5C" stroke="none"/></g>` +
      // Olof's nose!
      `<g transform="translate(-2 -162) scale(0.75)">${carrot()}</g>`,
  },
};

export const PROPS: Record<string, Prop> = { ...BUILTIN, ...CHRISTMAS_PROPS, ...BIRTHDAY_PROPS, ...FARM_PROPS, ...GENERATED_PROPS };
