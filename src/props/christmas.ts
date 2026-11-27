// Christmas props (episode 2, "Äntligen julafton!"). Same rules as every prop (style guide §11, src/props/lint.ts):
// navy outline, round shapes, one flat shade tone, palette colours, resting on y = 0, centred on x = 0, in
// character-frame units (a carrot is ~65 long; on the ground props are drawn ×1.28, held ones at the holder's scale).
import type { Prop } from './index';

const O = 'stroke="#2B2D5C" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const D = 'stroke="#2B2D5C" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

/** A ribbon cross and a bow on a box of width w, height h (resting on y = 0). */
function ribbon(w: number, h: number, col: string, bow = 1): string {
  const b = 26 * bow;
  return (
    `<path d="M0 ${-h} V0 M${-w / 2} ${-h / 2} H${w / 2}" fill="none" stroke="${col}" stroke-width="${Math.max(8, w * 0.07)}"/>` +
    `<g ${D}><path d="M0 ${-h} q${-b} ${-b} ${-b * 1.2} ${-b * 0.2} q${b * 0.2} ${b * 0.6} ${b * 1.2} ${b * 0.2}Z" fill="${col}"/>` +
    `<path d="M0 ${-h} q${b} ${-b} ${b * 1.2} ${-b * 0.2} q${-b * 0.2} ${b * 0.6} ${-b * 1.2} ${b * 0.2}Z" fill="${col}"/>` +
    `<circle cx="0" cy="${-h}" r="${7 * bow}" fill="${col}"/></g>`
  );
}

/** A wrapped box. */
const box = (w: number, h: number, paper: string, rib: string, bow = 1, pattern = '') =>
  `<g ${O}><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="8" fill="${paper}"/></g>` + pattern + `<g ${O} fill="none">${ribbon(w, h, rib, bow)}</g>`;

/** Kristoffer's old wooden toboggan: long, low sides, a curled front (pointing right) and a rope. */
const oldSled =
  `<g ${O}>` +
  `<path d="M-320 0 Q-336 0 -336 -20 V-62 Q-336 -72 -322 -72 H250 Q296 -72 304 -112 Q310 -150 276 -150 Q252 -146 260 -122 Q266 -104 250 -96 L250 0Z" fill="#C99A6B"/>` +
  `<path d="M-330 -40 H250 M-330 -20 H250" fill="none" stroke="#9C7148" stroke-width="4"/>` +
  `<path d="M-200 -72 V0 M-60 -72 V0 M80 -72 V0 M200 -72 V0" fill="none" stroke="#9C7148" stroke-width="3"/>` +
  `<path d="M270 -122 Q330 -70 300 -20" fill="none" stroke="#EADBBE" stroke-width="6"/>` +
  `</g>`;

/** The old toboggan, broken in the middle: two halves meeting in a V, with a jagged crack. */
const oldSledBroken =
  `<g transform="rotate(-24 0 0)"><g ${O}><path d="M-300 0 Q-316 0 -316 -20 V-60 Q-316 -70 -302 -70 H-10 L4 -56 L-8 -40 L6 -24 L-6 0Z" fill="#C99A6B"/>` +
  `<path d="M-310 -38 H-8 M-310 -18 H-6" fill="none" stroke="#9C7148" stroke-width="4"/></g></g>` +
  `<g transform="rotate(24 0 0)"><g ${O}><path d="M10 0 L22 -24 L8 -40 L20 -56 L8 -70 H220 Q266 -70 274 -110 Q280 -148 246 -148 Q222 -144 230 -120 Q236 -102 220 -94 L220 0Z" fill="#C99A6B"/>` +
  `<path d="M16 -38 H220 M14 -18 H220" fill="none" stroke="#9C7148" stroke-width="4"/></g></g>`;

/** The new sled from the king and queen: long, red with a gold folk pattern, seven cushioned seats. */
function newSled(): string {
  let seats = '';
  const cols = ['#3FB0A8', '#F2C14E', '#D9577A', '#96D4F4', '#3FB0A8', '#F2C14E', '#D9577A'];
  for (let i = 0; i < 7; i++) seats += `<path d="M${-372 + i * 96} -88 Q${-372 + i * 96} -112 ${-328 + i * 96} -112 Q${-284 + i * 96} -112 ${-284 + i * 96} -88Z" fill="${cols[i]}"/>`;
  let pattern = '';
  for (let x = -350; x < 300; x += 60) pattern += `<path d="M${x} -48 l15 -18 l15 18 l15 -18" fill="none" stroke="#F2C14E" stroke-width="5"/>`;
  return (
    `<g ${O}>` +
    seats +
    `<path d="M-380 0 Q-400 0 -400 -24 V-80 Q-400 -92 -386 -92 H320 Q376 -92 386 -140 Q394 -186 354 -186 Q326 -182 336 -152 Q342 -132 322 -122 L322 0Z" fill="#D0614F"/>` +
    `</g>` +
    pattern +
    `<path d="M-396 -16 H322" fill="none" stroke="#F2C14E" stroke-width="6"/>` +
    `<g ${D}><circle cx="352" cy="-160" r="12" fill="#F2C14E"/></g>`
  );
}

/** A knitted glove with n fingers and a thumb (a normal one has 4 + 1; the funny one 5 + 1, six in all). */
function glove(x: number, n: number, rot: number): string {
  let fingers = '';
  const w = 64;
  for (let i = 0; i < n; i++) {
    const fx = x - w / 2 + 6 + (i * (w - 12)) / (n - 1);
    fingers += `<rect x="${(fx - 6).toFixed(1)}" y="-108" width="12" height="40" rx="6" fill="#D9577A"/>`;
  }
  return (
    `<g transform="rotate(${rot} ${x} -40)"><g ${O}>` +
    fingers +
    `<path d="M${x + w / 2} -60 Q${x + w / 2 + 26} -74 ${x + w / 2 + 22} -54 Q${x + w / 2 + 14} -40 ${x + w / 2} -44Z" fill="#D9577A"/>` +
    `<path d="M${x - w / 2} 0 V-62 Q${x - w / 2} -76 ${x - w / 2 + 12} -76 H${x + w / 2 - 12} Q${x + w / 2} -76 ${x + w / 2} -62 V0Z" fill="#D9577A"/>` +
    `<rect x="${x - w / 2 - 4}" y="-14" width="${w + 8}" height="18" rx="6" fill="#FFF4E0"/>` +
    `</g><path d="M${x - 18} -44 l9 9 l9 -9 l9 9 l9 -9" fill="none" stroke="#FFF4E0" stroke-width="4" stroke-linecap="round"/></g>`
  );
}

/** A tiny peg figure inside the snow globe. */
const peg = (x: number, body: string, head: string, crown = false) =>
  `<g ${D}><path d="M${x - 6} -14 Q${x} -32 ${x + 6} -14Z" fill="${body}"/><circle cx="${x}" cy="-36" r="6" fill="${head}"/></g>` +
  (crown ? `<path d="M${x - 5} -42 l2 -6 l3 4 l3 -4 l2 6Z" fill="#F2C14E"/>` : '');

const snowGlobe =
  `<g ${O}><circle cx="0" cy="-70" r="52" fill="#CFEFFC"/></g>` +
  // the king and queen in the back row (with crowns), the five friends in front
  `<g transform="translate(0 -38) scale(0.8)">${peg(-14, '#5C8C9A', '#FFE5D6', true)}${peg(14, '#5C8C9A', '#FFE5D6', true)}</g>` +
  `<path d="M-46 -40 Q0 -30 46 -40 L44 -30 Q0 -20 -44 -30Z" fill="#FFFFFF"/>` +
  `<g transform="translate(0 -22)">` +
  peg(-32, '#96D4F4', '#FFE5D6') + peg(-18, '#6B4A8E', '#FFE5D6') + peg(-4, '#FFFFFF', '#FFFFFF') + peg(10, '#6E8B5E', '#FFE5D6') +
  `<g ${D}><ellipse cx="28" cy="-18" rx="9" ry="7" fill="#A0704A"/><circle cx="34" cy="-28" r="5" fill="#A0704A"/></g>` +
  `</g>` +
  `<path d="M-28 -104 Q-20 -114 -8 -116" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>` +
  `<g ${O}><path d="M-44 -18 H44 L38 0 H-38Z" fill="#C99A6B"/></g>` +
  `<path d="M-30 -9 h8 M-4 -9 h8 M22 -9 h8" stroke="#F2C14E" stroke-width="4" stroke-linecap="round"/>`;

/** Kristoffer's new green hat with a bell on top. */
const bellHat =
  `<g ${O}><path d="M-60 0 Q-62 -64 0 -70 Q62 -64 60 0Z" fill="#6E8B5E"/><rect x="-66" y="-14" width="132" height="22" rx="9" fill="#FFF4E0"/>` +
  `<path d="M-40 -36 l10 10 l10 -10 l10 10 l10 -10 l10 10 l10 -10 l10 10" stroke="#FFF4E0" stroke-width="4" fill="none"/>` +
  `<path d="M-14 -84 Q-14 -100 0 -100 Q14 -100 14 -84 L18 -72 H-18Z" fill="#F2C14E"/></g>` +
  `<g ${D}><circle cx="0" cy="-70" r="4" fill="#8A5A3B"/></g>`;

/** Olof's red Christmas hat with a floppy tip and a pompom. */
const santaHat =
  `<g ${O}><path d="M-58 0 Q-50 -70 0 -96 Q40 -110 70 -84 Q82 -72 74 -60 Q58 -76 34 -70 Q50 -40 54 0Z" fill="#C8453C"/>` +
  `<rect x="-66" y="-16" width="128" height="24" rx="11" fill="#FFFFFF"/><circle cx="76" cy="-56" r="15" fill="#FFFFFF"/></g>`;

/** The Christmas ham on a platter, with a mustard crust, cloves and a paper frill on the bone. */
const ham =
  `<g ${O}><ellipse cx="0" cy="-10" rx="110" ry="18" fill="#FFFFFF"/>` +
  `<path d="M-84 -16 Q-96 -76 -34 -96 Q34 -112 76 -70 Q98 -44 84 -16Z" fill="#FF9FB3"/>` +
  `<path d="M-80 -40 Q-80 -82 -30 -94 Q34 -110 74 -70 Q86 -56 84 -44 Q0 -60 -80 -40Z" fill="#EE9B3A"/>` +
  `<path d="M80 -60 L112 -76" stroke-width="12" fill="none"/><path d="M80 -60 L112 -76" stroke="#FFF4E0" stroke-width="6" fill="none"/>` +
  `<path d="M108 -86 l8 4 l-4 6 l8 4 l-6 6 l8 2" fill="none" stroke-width="3"/></g>` +
  `<g fill="#8A5A3B"><circle cx="-40" cy="-74" r="3.5"/><circle cx="-6" cy="-84" r="3.5"/><circle cx="28" cy="-80" r="3.5"/><circle cx="-20" cy="-60" r="3.5"/><circle cx="14" cy="-64" r="3.5"/><circle cx="48" cy="-64" r="3.5"/></g>`;

/** A porridge bowl: rice porridge with cinnamon (warm, with steam) or Olof's frozen "glassgröt". */
function bowl(frozen: boolean, big = false): string {
  const s = big ? 1.6 : 1;
  const mound = frozen ? '#CFEFFC' : '#FFF4E0';
  const top = frozen
    ? `<g fill="#FFFFFF" stroke="#2B2D5C" stroke-width="2.5"><path d="M-16 -66 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3Z"/><path d="M18 -58 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2Z"/></g>`
    : `<g fill="#8A5A3B"><circle cx="-14" cy="-58" r="3"/><circle cx="2" cy="-64" r="3"/><circle cx="16" cy="-56" r="3"/><circle cx="-2" cy="-52" r="3"/></g>` +
      `<path d="M-14 -84 q-8 -12 0 -24 M10 -88 q-8 -12 0 -24" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>`;
  const ladle = big ? `<g ${O}><path d="M30 -60 L70 -120" stroke-width="10"/><path d="M30 -60 L70 -120" stroke="#C99A6B" stroke-width="5"/></g>` : '';
  return (
    `<g transform="scale(${s})">` +
    `<g ${O}><path d="M-44 -46 Q-40 -76 0 -76 Q40 -76 44 -46Z" fill="${mound}"/></g>` +
    top +
    `<g ${O}><path d="M-52 -46 H52 Q50 -8 22 -2 L18 0 H-18 L-22 -2 Q-50 -8 -52 -46Z" fill="#FFFFFF"/></g>` +
    `<path d="M-48 -30 H48" stroke="#3FB0A8" stroke-width="6"/>` +
    `</g>` +
    ladle
  );
}

const almond = `<g ${D}><ellipse cx="0" cy="-8" rx="13" ry="8" fill="#E3CFA6"/></g><path d="M-6 -10 Q0 -6 6 -10" fill="none" stroke="#A0704A" stroke-width="2.5" stroke-linecap="round"/>`;

/** A big soft snowdrift (put it in front of the characters with layer: "front"). */
const snowPile =
  `<g ${O}><path d="M-380 0 Q-360 -120 -230 -130 Q-170 -200 -60 -170 Q20 -230 120 -170 Q230 -180 270 -110 Q370 -100 380 0Z" fill="#FFFFFF"/></g>` +
  `<path d="M-200 -60 Q-100 -90 0 -70 M80 -100 Q180 -120 260 -70" fill="none" stroke="#DCEBF7" stroke-width="10" stroke-linecap="round"/>`;

/** The soft, lumpy present (Anna's knitted gloves for Elsa). */
const presentSoft =
  `<g ${O}><path d="M-60 0 Q-74 -30 -56 -56 Q-36 -80 -6 -66 Q20 -84 46 -64 Q74 -46 60 -14 Q58 0 40 0Z" fill="#3FB0A8"/></g>` +
  `<path d="M-50 -30 Q0 -44 60 -30 M-4 -70 Q-10 -30 0 0" fill="none" stroke="#F2C14E" stroke-width="8"/>` +
  `<g ${D}><path d="M-6 -70 q-24 -22 -30 -4 q6 10 30 4 q24 -22 30 -4 q-6 10 -30 4" fill="#F2C14E"/></g>`;

export const CHRISTMAS_PROPS: Record<string, Prop> = {
  'old-sled': { id: 'old-sled', name: 'gammal pulka', svg: oldSled },
  'old-sled-broken': { id: 'old-sled-broken', name: 'trasig pulka', svg: oldSledBroken },
  'new-sled': { id: 'new-sled', name: 'ny pulka för sju', svg: newSled() },
  'santa-hat': { id: 'santa-hat', name: 'tomteluva', svg: santaHat },
  'bell-hat': { id: 'bell-hat', name: 'mössa med bjällra', svg: bellHat },
  gloves: { id: 'gloves', name: 'stickade vantar (en med sex fingrar)', svg: glove(-46, 4, -8) + glove(46, 5, 8) },
  'snow-globe': { id: 'snow-globe', name: 'snöglob av is', svg: snowGlobe },
  'present-soft': { id: 'present-soft', name: 'mjukt paket', svg: presentSoft },
  'present-small': { id: 'present-small', name: 'liten ask', svg: box(70, 56, '#D9577A', '#FFFFFF', 0.8) },
  'present-hat': { id: 'present-hat', name: 'paket (mössan)', svg: box(120, 90, '#F2C14E', '#C8453C') },
  'present-long': {
    id: 'present-long',
    name: 'långt smalt paket',
    svg: box(210, 40, '#FFF4E0', '#C8453C', 1.3, `<path d="M-80 -40 l-20 40 M-40 -40 l-20 40 M40 -40 l-20 40 M80 -40 l-20 40" stroke="#3FB0A8" stroke-width="6"/>`),
  },
  'present-giant': {
    id: 'present-giant',
    name: 'jättestort paket',
    // drawn at half size: use it with scale 2 so it hides the new sled
    svg: box(420, 160, '#3FB0A8', '#F2C14E', 1.3, `<g fill="#FFFFFF" opacity="0.6"><circle cx="-150" cy="-120" r="7"/><circle cx="-100" cy="-40" r="7"/><circle cx="130" cy="-110" r="7"/><circle cx="95" cy="-36" r="7"/></g>`),
  },
  ham: { id: 'ham', name: 'julskinka', svg: ham },
  porridge: { id: 'porridge', name: 'risgrynsgröt', svg: bowl(false) },
  'porridge-big': { id: 'porridge-big', name: 'stor skål risgrynsgröt', svg: bowl(false, true) },
  'ice-porridge': { id: 'ice-porridge', name: 'glassgröt', svg: bowl(true) },
  almond: { id: 'almond', name: 'mandel', svg: almond },
  'snow-pile': { id: 'snow-pile', name: 'snöhög', svg: snowPile },
};
