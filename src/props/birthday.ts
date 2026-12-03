// Props for episode 3, "Grattis, Anna!". Same rules as every prop (style guide §11, src/props/lint.ts): navy
// outline, round shapes, one flat shade tone, palette colours, resting on y = 0, centred on x = 0, in
// character-frame units (on the ground props are drawn ×1.28; held ones at the holder's scale).
import type { Prop } from './index';

const O = 'stroke="#2B2D5C" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const D = 'stroke="#2B2D5C" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

// ---------------------------------------------------------------- the birthday cake on a tray
/** Five candles on the cake; lit, or just blown out with a curl of smoke. */
function cake(lit: boolean): string {
  let candles = '';
  [-44, -22, 0, 22, 44].forEach((x, i) => {
    const y = -96 - (i % 2) * 4;
    candles += `<g ${D}><rect x="${x - 5}" y="${y - 30}" width="10" height="32" rx="4" fill="${['#96D4F4', '#F2C14E', '#D9577A', '#3FB0A8', '#FFF4E0'][i]}"/></g>`;
    candles += lit
      ? `<g ${D}><path d="M${x} ${y - 52} Q${x + 8} ${y - 42} ${x + 6} ${y - 36} Q${x} ${y - 30} ${x - 6} ${y - 36} Q${x - 8} ${y - 42} ${x} ${y - 52}Z" fill="#F6C945"/></g><circle cx="${x}" cy="${y - 38}" r="3" fill="#FFF4E0"/>`
      : `<path d="M${x} ${y - 32} q-6 -8 0 -16 q6 -8 0 -16" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.8"/>`;
  });
  const glow = lit ? `<ellipse cx="0" cy="-140" rx="78" ry="34" fill="#F6C945" opacity="0.25"/>` : '';
  return (
    glow +
    // the tray with handles
    `<g ${O}><path d="M-110 -14 H110 L98 0 H-98Z" fill="#C99A6B"/><path d="M-110 -14 q-14 -2 -14 -10 M110 -14 q14 -2 14 -10" fill="none"/></g>` +
    // a carrot-coloured cake (Sven's favourite flavour too) with cream and pink icing
    `<g ${O}><path d="M-70 -16 V-80 Q-70 -96 0 -96 Q70 -96 70 -80 V-16 Q0 -8 -70 -16Z" fill="#FFF4E0"/></g>` +
    `<path d="M-68 -50 Q0 -40 68 -50" fill="none" stroke="#F28C38" stroke-width="10"/>` +
    `<g ${O}><path d="M-72 -82 Q-72 -100 0 -100 Q72 -100 72 -82 Q66 -66 58 -76 Q48 -62 38 -76 Q26 -60 14 -76 Q2 -62 -10 -76 Q-22 -60 -34 -76 Q-46 -62 -56 -76 Q-66 -66 -72 -82Z" fill="#FF9FB3"/></g>` +
    [-50, -16, 18, 52].map((x) => `<g ${D}><circle cx="${x}" cy="${-88}" r="6" fill="#D9405A"/></g>`).join('') +
    candles
  );
}

// ---------------------------------------------------------------- Olof's present
/** Olof's little wrapped box, dripping: the snowball inside is melting. */
const presentDrip =
  `<g ${O}><rect x="-36" y="-54" width="72" height="54" rx="7" fill="#96D4F4"/></g>` +
  `<path d="M0 -54 V0 M-36 -27 H36" stroke="#F2C14E" stroke-width="7"/>` +
  `<g ${D}><path d="M0 -54 q-20 -18 -24 -2 q4 8 24 2 q20 -18 24 -2 q-4 8 -24 2" fill="#F2C14E"/></g>` +
  `<g ${D} fill="#9BD9F7"><path d="M-22 4 q-5 8 0 12 q5 -4 0 -12Z"/><path d="M14 6 q-4 7 0 10 q4 -3 0 -10Z"/></g>`;
/** The same box, open: full of water. */
const boxWater =
  `<g ${O}><path d="M-38 -48 H38 V0 H-38Z" fill="#96D4F4"/><path d="M-38 -48 L-52 -64 M38 -48 L52 -64" fill="none"/></g>` +
  `<g ${D}><ellipse cx="0" cy="-46" rx="34" ry="8" fill="#5FA8D6"/></g>` +
  `<path d="M-18 -46 q8 -4 16 0 M6 -44 q6 -3 12 0" fill="none" stroke="#CFEFFC" stroke-width="3" stroke-linecap="round"/>`;
/** The box with a small, glittering snowball in it again (after Elsa's frosty breath). */
const boxSnowball =
  `<g ${O}><path d="M-38 -48 H38 V0 H-38Z" fill="#96D4F4"/><path d="M-38 -48 L-52 -64 M38 -48 L52 -64" fill="none"/></g>` +
  `<g ${O}><circle cx="0" cy="-66" r="28" fill="#FFFFFF"/></g><path d="M-14 -80 q8 -6 16 -4" fill="none" stroke="#DCEBF7" stroke-width="5" stroke-linecap="round"/>` +
  `<g fill="#FFFFFF" stroke="#2B2D5C" stroke-width="2.5"><path d="M26 -96 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3Z"/><path d="M-34 -84 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2Z"/></g>`;

// ---------------------------------------------------------------- skates
/** One white skate boot with red laces and a steel blade (toe to the right). */
function skate(x: number, y: number, rot: number): string {
  return (
    `<g transform="translate(${x} ${y}) rotate(${rot})">` +
    `<g ${O}><path d="M-34 -14 H38 Q52 -14 50 -4 Q46 2 36 2 H-36 Q-42 2 -42 -6Z" fill="#DCEBF7"/></g>` + // blade
    `<g ${O}><path d="M-34 -16 V-74 Q-34 -84 -22 -84 H2 Q10 -84 10 -74 V-46 Q36 -44 40 -26 Q40 -16 32 -16Z" fill="#FFFFFF"/></g>` + // boot
    `<path d="M-6 -70 l12 6 M-6 -58 l12 6 M-6 -46 l12 6" stroke="#D9577A" stroke-width="5" stroke-linecap="round"/>` +
    `</g>`
  );
}
/** A pair tied together at the laces (to hang from Sven's antlers or be held up); the knot is at (0, -150). */
const skatesPair =
  `<path d="M0 -150 Q-30 -120 -40 -84 M0 -150 Q30 -120 40 -84" fill="none" stroke="#D9577A" stroke-width="5" stroke-linecap="round"/>` +
  `<g ${D}><circle cx="0" cy="-150" r="7" fill="#D9577A"/></g>` +
  skate(-40, 0, -6) + skate(44, 4, 8);
/** A skate blade alone, to put under someone's boot (attach to a foot part, just below the boot). */
const blade =
  `<g ${D}><path d="M-26 0 H22 Q32 0 30 6 Q28 10 22 10 H-24 Q-28 10 -28 6Z" fill="#DCEBF7"/><path d="M-18 0 V-4 M14 0 V-4" fill="none"/></g>`;

// ---------------------------------------------------------------- snow lanterns (snölyktor)
/** A ball of snow at (x, y) with radius r (a soft shade on the lower right). */
const ball = (x: number, y: number, r: number) =>
  `<g ${D}><circle cx="${x}" cy="${y}" r="${r}" fill="#FFFFFF"/></g><path d="M${x + r * 0.2} ${y + r * 0.75} Q${x + r * 0.75} ${y + r * 0.55} ${x + r * 0.8} ${y}" fill="none" stroke="#DCEBF7" stroke-width="${Math.max(3, r * 0.25)}" stroke-linecap="round"/>`;
/** Rows of snowballs from the bottom up: big ones at the bottom, smaller and smaller towards the top. */
function lanternRows(rows: number): string {
  const spec: [number, number][] = [[5, 20], [4, 17], [3, 14], [2, 12], [1, 10]]; // (balls, radius) per row
  let o = '';
  let y = 0;
  spec.slice(0, rows).forEach(([nb, r], i) => {
    y -= i === 0 ? r : r + spec[i - 1][1] * 0.75;
    const w = (nb - 1) * r * 1.85;
    for (let k = 0; k < nb; k++) {
      const x = -w / 2 + k * r * 1.85;
      // the gap in the middle of the second row, where the light shines out
      if (i === 1 && k === 1) continue;
      o += ball(x, y, r);
    }
  });
  return o;
}
function snowLantern(lit: boolean, rows = 5): string {
  // the candle sits in the gap in the second row (x -16, y -52)
  const candle = lit
    ? `<g ${D}><ellipse cx="-16" cy="-52" rx="12" ry="13" fill="#F6C945"/></g><ellipse cx="-16" cy="-54" rx="5" ry="7" fill="#FFF4E0"/>`
    : `<g ${D}><ellipse cx="-16" cy="-52" rx="12" ry="13" fill="#5C6E95"/></g>`;
  const glow = lit
    ? `<circle cx="-16" cy="-52" r="64" fill="#F6C945" opacity="0.18"/><circle cx="-16" cy="-52" r="34" fill="#F6C945" opacity="0.3"/><ellipse cx="0" cy="4" rx="90" ry="14" fill="#F6C945" opacity="0.22"/>`
    : '';
  return (rows >= 2 ? candle : '') + lanternRows(rows) + glow;
}
/** A lantern that has fallen over: a heap of snowballs with one big snowball on top. */
const lanternFallen =
  `<g ${O}><path d="M-110 0 Q-100 -40 -60 -44 Q-30 -70 10 -56 Q50 -70 80 -44 Q110 -36 112 0Z" fill="#FFFFFF"/></g>` +
  ball(-70, -20, 16) + ball(70, -18, 14) + ball(-30, -50, 13) + ball(40, -48, 12) + ball(6, -88, 40);

// ---------------------------------------------------------------- the snow on the pond
/** A lumpy cover of snow over the frozen pond (wide and flat; drawn at scale 3 to fit the pond in Slottsträdgården). */
const pondSnow =
  `<g ${O}><path d="M-236 3 Q-238 -12 -200 -16 Q-170 -24 -130 -20 Q-90 -27 -40 -22 Q10 -29 60 -22 Q110 -28 150 -20 Q200 -24 226 -14 Q244 -6 236 6 Q226 20 180 22 Q120 27 60 23 Q0 28 -60 23 Q-130 27 -190 21 Q-232 17 -236 3Z" fill="#FFFFFF"/></g>` +
  `<path d="M-180 -4 Q-120 -12 -60 -6 M20 -8 Q90 -14 160 -6 M-120 12 Q-60 6 0 12 M60 10 Q120 4 190 10" fill="none" stroke="#DCEBF7" stroke-width="5" stroke-linecap="round"/>`;

// ---------------------------------------------------------------- the planet telescope
/** The little telescope tube: blue with gold bands, lens to the right, eyepiece at the left end. */
const tube = (len: number) =>
  `<g ${O}><path d="M${-len / 2} -9 H${len / 2 - 10} L${len / 2} -14 V14 L${len / 2 - 10} 9 H${-len / 2}Z" fill="#5C8C9A"/></g>` +
  `<g ${D}><rect x="${len / 2 - 6}" y="-16" width="10" height="32" rx="3" fill="#F2C14E"/><rect x="${-len / 2 - 14}" y="-6" width="16" height="12" rx="3" fill="#F2C14E"/></g>` +
  `<path d="M${-len / 4} -9 V9 M${len / 8} -9 V9" stroke="#F2C14E" stroke-width="6"/>` +
  `<path d="M${len / 2 + 4} -8 V8" stroke="#CFEFFC" stroke-width="3" stroke-linecap="round"/>`;
/** Held in the hands (centre at 0,0). */
const telescopeHeld = tube(150);
/** On its wooden tripod, pointing up to the sky (to the right). */
const telescopeStand =
  `<g ${O}><path d="M0 -120 L-46 0 M0 -120 L46 0 M0 -120 L8 0" fill="none" stroke-width="12"/></g>` +
  `<path d="M0 -120 L-46 0 M0 -120 L46 0 M0 -120 L8 0" fill="none" stroke="#C99A6B" stroke-width="6" stroke-linecap="round"/>` +
  `<g ${D}><circle cx="0" cy="-122" r="10" fill="#F2C14E"/></g>` +
  `<g transform="translate(6 -140) rotate(-34)">${tube(170)}</g>`;

// ---------------------------------------------------------------- views through the telescope
/**
 * What Anna sees through the eyepiece: the room goes dark round a round window of night sky with the planet in it.
 * Put it in front of everything at the middle of the screen: x 0.5 (on a one-screen place), height 0.4, scale 5,
 * layer front, with the camera on wide.
 */
function scopeView(planet: string): string {
  const R = 72;
  let stars = '';
  [[-50, -30], [40, -50], [-30, 46], [52, 30], [-60, 10], [10, 58], [-12, -60]].forEach(([x, y], i) => (stars += `<circle cx="${x}" cy="${y}" r="${i % 2 ? 1.2 : 1.8}" fill="#FFFFFF"/>`));
  return (
    // the dark room round the eyepiece (a big square with a round hole)
    `<path fill-rule="evenodd" d="M-320 -320 H320 V320 H-320Z M${R} 0 A${R} ${R} 0 1 0 ${-R} 0 A${R} ${R} 0 1 0 ${R} 0Z" fill="#2B2D5C"/>` +
    `<circle cx="0" cy="0" r="${R}" fill="#1E2A5C"/>` +
    stars +
    planet +
    `<circle cx="0" cy="0" r="${R}" fill="none" stroke="#2B2D5C" stroke-width="5"/><circle cx="0" cy="0" r="${R + 4}" fill="none" stroke="#5C6E95" stroke-width="3"/>`
  );
}
/** Jupiter: a striped ball with its red spot, and four little moons in a row beside it. */
const jupiter =
  `<g ${D}><circle cx="-6" cy="0" r="26" fill="#F1E2C4"/></g>` +
  `<path d="M-30 -10 Q-6 -14 18 -10 M-31 2 Q-6 -2 19 2 M-28 12 Q-6 9 16 12" fill="none" stroke="#A0704A" stroke-width="4" stroke-linecap="round"/>` +
  `<path d="M-27 -16 Q-6 -20 14 -16" fill="none" stroke="#E3CFA6" stroke-width="4" stroke-linecap="round"/>` +
  `<g ${D}><ellipse cx="4" cy="7" rx="5" ry="3" fill="#D0614F"/></g>` +
  [-58, -44, 34, 50].map((x) => `<circle cx="${x}" cy="${(x % 3) - 1}" r="2.6" fill="#FFF4E0"/>`).join('');
/** Saturn: a pale yellow ball with its ring of ice and stone, tilted. */
const saturn =
  `<g transform="rotate(-16)">` +
  `<path d="M-44 0 A44 13 0 0 1 44 0" fill="none" stroke="#2B2D5C" stroke-width="9"/><path d="M-44 0 A44 13 0 0 1 44 0" fill="none" stroke="#EADBBE" stroke-width="5"/>` +
  `<g ${D}><circle cx="0" cy="0" r="20" fill="#F2C14E"/></g><path d="M-18 -6 Q0 -9 18 -6 M-19 5 Q0 2 19 5" fill="none" stroke="#E3CFA6" stroke-width="3"/>` +
  `<path d="M-44 0 A44 13 0 0 0 44 0" fill="none" stroke="#2B2D5C" stroke-width="9"/><path d="M-44 0 A44 13 0 0 0 44 0" fill="none" stroke="#EADBBE" stroke-width="5"/>` +
  `</g>`;

// ---------------------------------------------------------------- Stjärntornet's roof hatch, and a blanket
/**
 * The sliding hatch in Stjärntornet's roof (wooden boards, a brass handle). It covers the opening exactly at
 * x 0.5, height 0.696, scale 1.6; slide it to x 0.655 (tween) to open it.
 */
const roofHatch =
  `<g ${O}><rect x="-70" y="-128" width="140" height="128" rx="4" fill="#8A5A3B"/></g>` +
  `<path d="M-35 -126 V-2 M0 -126 V-2 M35 -126 V-2" stroke="#5A3E2B" stroke-width="4"/>` +
  `<g ${D}><rect x="-66" y="-30" width="132" height="10" rx="3" fill="#F2C14E"/><circle cx="50" cy="-70" r="7" fill="#F2C14E"/></g>`;
/**
 * Anna's rumpled pink duvet, pulled up to her chin: put it in front of her (layer front) while she lies in bed
 * (the flopBack action), and kick it off when she wakes. About x her + 0.01, height -0.1, scale 1 (it reaches
 * below the bottom of the picture).
 */
const duvetAnna =
  `<g ${O}><path d="M-150 0 Q-160 -60 -146 -130 Q-140 -176 -96 -184 Q-40 -196 0 -180 Q50 -198 100 -180 Q150 -170 152 -120 Q160 -60 150 0Z" fill="#D9577A"/></g>` +
  `<path d="M-128 -156 Q-60 -176 0 -160 Q60 -178 130 -152" fill="none" stroke="#FFF4E0" stroke-width="12" stroke-linecap="round"/>` +
  `<path d="M-80 -110 Q-70 -60 -84 -20 M40 -120 Q56 -70 44 -20" fill="none" stroke="#D9405A" stroke-width="5" stroke-linecap="round"/>` +
  `<g fill="#FF9FB3"><circle cx="-110" cy="-80" r="7"/><circle cx="90" cy="-96" r="7"/><circle cx="-10" cy="-50" r="7"/><circle cx="110" cy="-34" r="6"/><circle cx="-40" cy="-120" r="6"/></g>`;
/** A soft knitted blanket, draped (put it in front of someone sleeping). */
const blanket =
  `<g ${O}><path d="M-110 0 Q-118 -60 -80 -78 Q-30 -96 20 -84 Q80 -94 108 -66 Q122 -30 110 0Z" fill="#5C8C9A"/></g>` +
  `<path d="M-100 -24 Q0 -40 104 -24 M-96 -50 Q0 -66 100 -50" fill="none" stroke="#FFF4E0" stroke-width="6"/>` +
  `<path d="M-70 -40 l8 -8 l8 8 l8 -8 l8 8 M20 -40 l8 -8 l8 8 l8 -8 l8 8" fill="none" stroke="#F2C14E" stroke-width="4" stroke-linecap="round"/>`;

export const BIRTHDAY_PROPS: Record<string, Prop> = {
  'birthday-cake': { id: 'birthday-cake', name: 'födelsedagstårta med tända ljus', svg: cake(true) },
  'birthday-cake-out': { id: 'birthday-cake-out', name: 'födelsedagstårta, ljusen utblåsta', svg: cake(false) },
  'present-drip': { id: 'present-drip', name: 'Olofs droppande paket', svg: presentDrip },
  'box-water': { id: 'box-water', name: 'ask med vatten', svg: boxWater },
  'box-snowball': { id: 'box-snowball', name: 'ask med glittrande snöboll', svg: boxSnowball },
  skates: { id: 'skates', name: 'skridskor (ett par, ihopknutna)', svg: skatesPair },
  'skate-blade': { id: 'skate-blade', name: 'skridskoskena (under en känga)', svg: blade },
  'snow-lantern': { id: 'snow-lantern', name: 'snölykta', svg: snowLantern(false) },
  'snow-lantern-lit': { id: 'snow-lantern-lit', name: 'tänd snölykta', svg: snowLantern(true) },
  'snow-lantern-half': { id: 'snow-lantern-half', name: 'halvbyggd snölykta', svg: snowLantern(false, 3) },
  'snow-lantern-fallen': { id: 'snow-lantern-fallen', name: 'rasad snölykta', svg: lanternFallen },
  'snowball-big': { id: 'snowball-big', name: 'jättestor snöboll', svg: ball(0, -40, 40) },
  'snowball-tiny': { id: 'snowball-tiny', name: 'pytteliten snöboll', svg: ball(0, -9, 9) },
  'pond-snow': { id: 'pond-snow', name: 'snö på dammen', svg: pondSnow },
  telescope: { id: 'telescope', name: 'planetkikare', svg: telescopeHeld },
  'telescope-stand': { id: 'telescope-stand', name: 'planetkikare på stativ', svg: telescopeStand },
  'scope-view-jupiter': { id: 'scope-view-jupiter', name: 'Jupiter i kikaren', svg: scopeView(jupiter) },
  'scope-view-saturn': { id: 'scope-view-saturn', name: 'Saturnus i kikaren', svg: scopeView(saturn) },
  'roof-hatch': { id: 'roof-hatch', name: 'takluckan i Stjärntornet', svg: roofHatch },
  blanket: { id: 'blanket', name: 'filt', svg: blanket },
  'duvet-anna': { id: 'duvet-anna', name: 'Annas täcke', svg: duvetAnna },
};
