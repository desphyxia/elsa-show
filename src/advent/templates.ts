// The templates (mallar) for the days that need one: things to cut out, colour, fold or play with.
// Each is drawn in an area of 182 × 255 mm, in units of 0.1 mm (1820 × 2550), below a title.
// Dashed navy lines are for cutting; light-blue dashed lines are for folding or following.
import { C, ICONS, character, face, snowflake, starShape } from './art';
import type { TemplateId } from './days';
import { castleAt } from './poster';

export const T_W = 1820;
export const T_H = 2550;

export interface Template {
  title: string;
  /** One line for the grown-up, under the title. */
  hint: string;
  svg: string;
}

const O = (w = 6) => `stroke="${C.navy}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const CUT = `fill="none" stroke="${C.navy}" stroke-width="5" stroke-dasharray="22 14"`;
const FOLD = `fill="none" stroke="${C.iceBlue}" stroke-width="6" stroke-dasharray="10 14" stroke-linecap="round"`;
const FONT = `font-family="Fredoka, sans-serif" font-weight="600"`;

const text = (x: number, y: number, s: string, size: number, fill: string = C.navy, anchor = 'middle', weight = 600) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Fredoka, sans-serif" font-weight="${weight}" font-size="${size}" fill="${fill}">${s}</text>`;

/** Hollow, dotted letters to trace with a finger or a pen. */
const trace = (x: number, y: number, s: string, size: number, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" ${FONT} font-size="${size}" fill="none" stroke="#7F95C2" stroke-width="${Math.max(5, size / 32)}" stroke-dasharray="${size / 22} ${size / 18}" stroke-linecap="round" letter-spacing="${size / 12}">${s}</text>`;

/** A picture (200×200 box) placed at (x, y) with side `s`. */
const pic = (markup: string, x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${(s / 200).toFixed(4)})">${markup}</g>`;

const star5 = (cx: number, cy: number, R: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = ((-90 + i * 36) * Math.PI) / 180;
    const rr = i % 2 ? r : R;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
};

const heart = (cx: number, cy: number, s: number) =>
  `M${cx} ${cy + 0.72 * s} C${cx - 0.6 * s} ${cy + 0.3 * s} ${cx - 0.78 * s} ${cy - 0.02 * s} ${cx - 0.7 * s} ${cy - 0.3 * s} C${cx - 0.62 * s} ${cy - 0.6 * s} ${cx - 0.2 * s} ${cy - 0.64 * s} ${cx} ${cy - 0.34 * s} C${cx + 0.2 * s} ${cy - 0.64 * s} ${cx + 0.62 * s} ${cy - 0.6 * s} ${cx + 0.7 * s} ${cy - 0.3 * s} C${cx + 0.78 * s} ${cy - 0.02 * s} ${cx + 0.6 * s} ${cy + 0.3 * s} ${cx} ${cy + 0.72 * s}Z`;

/** A folk-stripe border, like Anna's apron. */
const folkFrame = (x: number, y: number, w: number, h: number, r = 40) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${C.cream}" ${O(8)}/>` +
  `<rect x="${x + 26}" y="${y + 26}" width="${w - 52}" height="${h - 52}" rx="${r - 16}" fill="none" stroke="${C.raspberry}" stroke-width="12"/>` +
  `<rect x="${x + 46}" y="${y + 46}" width="${w - 92}" height="${h - 92}" rx="${r - 26}" fill="none" stroke="${C.yellow}" stroke-width="8" stroke-dasharray="2 22" stroke-linecap="round"/>` +
  `<rect x="${x + 62}" y="${y + 62}" width="${w - 124}" height="${h - 124}" rx="${r - 32}" fill="#fff" stroke="${C.teal}" stroke-width="8"/>`;

const T: Record<TemplateId, () => Template> = {
  portrait: () => ({
    title: 'Porträttgalleriet',
    hint: 'Elsa ritar sig själv i ramen. Spara teckningen, eller fotografera den: den ska upp på väggen i slottet.',
    svg:
      `<rect x="80" y="40" width="1660" height="2160" rx="60" fill="${C.yellow}" ${O(10)}/>` +
      `<rect x="130" y="90" width="1560" height="2060" rx="40" fill="#E9B84A" ${O(6)}/>` +
      Array.from({ length: 13 }, (_, i) => `<circle cx="${210 + i * 116}" cy="66" r="12" fill="${[C.raspberry, C.teal][i % 2]}"/><circle cx="${210 + i * 116}" cy="2174" r="12" fill="${[C.raspberry, C.teal][i % 2]}"/>`).join('') +
      `<rect x="190" y="150" width="1440" height="1940" rx="24" fill="#fff" ${O(6)}/>` +
      snowflake(910, 40, 60, C.iceBlue, 10) +
      `<rect x="420" y="2240" width="980" height="290" rx="40" fill="${C.cream}" ${O(8)}/>` +
      text(910, 2320, 'Slottets julhjälpare', 64, C.ink) +
      trace(910, 2480, 'ELSA', 170),
  }),

  snowflakes: () => {
    const flake = (cx: number, cy: number, R: number) => {
      let o = `<circle cx="${cx}" cy="${cy}" r="${R}" ${CUT}/>`;
      for (const a of [0, 60, 120]) {
        const r = (a * Math.PI) / 180;
        o += `<path d="M${cx - Math.cos(r) * R} ${cy - Math.sin(r) * R} L${cx + Math.cos(r) * R} ${cy + Math.sin(r) * R}" ${FOLD}/>`;
      }
      // ideas for cuts in the top wedge (between -120° and -60°), drawn lightly
      const p = (ang: number, t: number) => [cx + Math.cos((ang * Math.PI) / 180) * R * t, cy + Math.sin((ang * Math.PI) / 180) * R * t];
      const notch = (ang: number, t: number, s: number) => {
        const [x, y] = p(ang, t);
        return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s}" fill="${C.snowShade}" stroke="${C.bgLine}" stroke-width="4"/>`;
      };
      o += notch(-120, 0.45, 40) + notch(-120, 0.75, 34) + notch(-60, 0.6, 46) + notch(-90, 1, 60) + notch(-90, 0.3, 30);
      return o;
    };
    const step = (x: number, label: string, shape: string) =>
      `<g transform="translate(${x} 0)">${shape}${text(0, 130, label, 44, C.ink)}</g>`;
    return {
      title: 'Snöflingor till Stora salen',
      hint: 'Klipp ut cirkeln, vik på mitten, vik sedan i tre delar. Klipp små hack (de grå prickarna är idéer) och veckla upp.',
      svg:
        `<g transform="translate(310 60)">` +
        step(0, '1. Klipp', `<circle cx="0" cy="30" r="70" fill="#fff" ${O(5)}/>`) +
        step(400, '2. Vik', `<path d="M-70 60 A70 70 0 0 1 70 60Z" fill="#fff" ${O(5)}/>`) +
        step(800, '3. Vik i tre', `<path d="M0 80 L-40 0 A90 90 0 0 1 40 0Z" fill="#fff" ${O(5)}/>`) +
        step(1200, '4. Klipp hack', `<path d="M0 80 L-40 0 A90 90 0 0 1 40 0Z" fill="#fff" ${O(5)}/><circle cx="0" cy="8" r="14" fill="${C.snowShade}" ${O(3)}/><circle cx="-22" cy="44" r="10" fill="${C.snowShade}" ${O(3)}/>`) +
        `</g>` +
        flake(910, 820, 560) +
        flake(910, 1960, 560),
    };
  },

  icewatch: () => {
    const box = (y: number, day: string) =>
      `<rect x="40" y="${y}" width="1740" height="720" rx="40" fill="#fff" ${O(6)}/>` +
      text(110, y + 100, day, 72, C.navy, 'start') +
      `<rect x="80" y="${y + 140}" width="1060" height="540" rx="24" fill="${C.skyLight}" stroke="${C.bgLine}" stroke-width="4"/>` +
      text(610, y + 420, 'Rita isen här', 48, C.bgLine) +
      text(1460, y + 170, 'Hur mycket har smält?', 44, C.ink) +
      [['Inget', 1], ['Lite', 0.6], ['Mycket', 0.25]]
        .map(([label, k], i) => {
          const cy = y + 280 + i * 150;
          const s = 90 * (k as number);
          return (
            `<circle cx="1230" cy="${cy}" r="44" fill="#fff" ${O(5)}/>` +
            `<g transform="translate(1340 ${cy})"><path d="M${-s * 0.9} ${s * 0.4} L0 ${-s * 0.5} L${s * 0.9} ${s * 0.4}Z" fill="${C.ice}" ${O(4)}/><ellipse cx="0" cy="${s * 0.4 + 8}" rx="${70 - s * 0.4}" ry="14" fill="${C.iceDeep}" opacity="0.7"/></g>` +
            text(1460, cy + 16, label as string, 48, C.navy, 'start')
          );
        })
        .join('');
    return {
      title: 'Iskollen',
      hint: 'Titta på isprydnaderna varje dag. Rita dem, och kryssa i hur mycket som har smält.',
      svg: box(20, 'Fredag 4 december') + box(820, 'Lördag 5 december') + box(1620, 'Söndag 6 december'),
    };
  },

  cookies: () => {
    let o = '';
    for (let i = 0; i < 20; i++) {
      const cx = 250 + (i % 4) * 440, cy = 200 + Math.floor(i / 4) * 470;
      const k = i % 4;
      const shape =
        k === 0 ? `<polygon points="${star5(cx, cy, 170, 82)}" fill="#fff" ${O(7)}/>`
        : k === 1 ? `<path d="${heart(cx, cy, 190)}" fill="#fff" ${O(7)}/>`
        : k === 2 ? `<circle cx="${cx}" cy="${cy}" r="150" fill="#fff" ${O(7)}/><path d="M${cx - 90} ${cy} Q${cx} ${cy + 60} ${cx + 90} ${cy}" fill="none" stroke="${C.bgLine}" stroke-width="6" stroke-dasharray="4 16" stroke-linecap="round"/>`
        : /* a reindeer: a heart upside down, with antlers */
          `<path d="M${cx - 60} ${cy - 100} l-40 -70 m20 35 l-40 0 M${cx + 60} ${cy - 100} l40 -70 m-20 35 l40 0" fill="none" ${O(14)}/><path d="M${cx - 60} ${cy - 100} l-40 -70 m20 35 l-40 0 M${cx + 60} ${cy - 100} l40 -70 m-20 35 l40 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` +
            `<path d="${heart(cx, cy, 180)}" transform="rotate(180 ${cx} ${cy})" fill="#fff" ${O(7)}/><circle cx="${cx}" cy="${cy + 92}" r="26" fill="#fff" ${O(6)}/>`;
      o += shape + text(cx, cy + 222, String(i + 1), 56, C.ink);
    }
    return { title: 'Räkna pepparkakorna', hint: 'Färglägg en pepparkaka för varje kaka ni bakade. Hur långt räckte det?', svg: o };
  },

  clock: () => {
    const cx = 910, cy = 830, R = 720;
    let o = `<circle cx="${cx}" cy="${cy}" r="${R}" ${CUT}/><circle cx="${cx}" cy="${cy}" r="${R - 30}" fill="#fff" ${O(10)}/>`;
    o += `<circle cx="${cx}" cy="${cy}" r="${R - 230}" fill="${C.cream}" stroke="${C.raspberry}" stroke-width="6"/>`;
    for (let m = 0; m < 60; m++) {
      const a = ((m * 6 - 90) * Math.PI) / 180;
      const r0 = R - (m % 5 ? 70 : 100), r1 = R - 40;
      o += `<path d="M${(cx + Math.cos(a) * r0).toFixed(1)} ${(cy + Math.sin(a) * r0).toFixed(1)} L${(cx + Math.cos(a) * r1).toFixed(1)} ${(cy + Math.sin(a) * r1).toFixed(1)}" stroke="${C.iceBlue}" stroke-width="${m % 5 ? 6 : 12}" stroke-linecap="round"/>`;
    }
    for (let h = 1; h <= 12; h++) {
      const a = ((h * 30 - 90) * Math.PI) / 180;
      const r = R - 170;
      o += text(cx + Math.cos(a) * r, cy + Math.sin(a) * r + 50, String(h), 150, C.raspberry);
    }
    o += `<circle cx="${cx}" cy="${cy}" r="20" fill="#fff" ${O(5)}/>` + text(cx, cy + 240, 'Klocktornet', 56, C.ink);
    // the hands: short and red (the hour), long and blue (the minutes)
    const hand = (x: number, y: number, len: number, wid: number, fill: string, label: string) =>
      `<path d="M${x} ${y - wid} L${x + len - wid} ${y - wid * 0.6} L${x + len} ${y} L${x + len - wid} ${y + wid * 0.6} L${x} ${y + wid} A${wid} ${wid} 0 0 1 ${x} ${y - wid}Z" fill="${fill}" ${O(6)}/>` +
      `<circle cx="${x}" cy="${y}" r="14" fill="#fff" ${O(4)}/>` +
      `<path d="M${x - wid - 26} ${y - wid - 26} H${x + len + 26} V${y + wid + 26} H${x - wid - 26}Z" ${CUT}/>` +
      text(x + len / 2, y + wid + 90, label, 46, C.ink);
    o += hand(260, 1820, 470, 60, C.raspberry, 'Lilla visaren: timmen');
    o += hand(260, 2200, 660, 44, C.iceBlue, 'Stora visaren: minuterna');
    o += `<g transform="translate(1180 1660)">${pic(ICONS.clock(), 160, 0, 300)}</g>`;
    return { title: 'En egen klocka', hint: 'Klipp ut urtavlan och visarna. Fäst visarna i mitten med en splint eller en piprensare.', svg: o };
  },

  card: () => {
    const insert = (y: number) =>
      `<rect x="80" y="${y}" width="1660" height="1150" rx="30" ${CUT}/>` +
      `<polygon points="${star5(250, y + 190, 110, 52)}" fill="#fff" ${O(6)}/><polygon points="${star5(1570, y + 190, 110, 52)}" fill="#fff" ${O(6)}/>` +
      trace(910, y + 420, 'GOD JUL', 280) +
      text(910, y + 620, 'önskar', 80, C.ink, 'middle', 500) +
      trace(910, y + 960, 'ELSA', 300) +
      `<polygon points="${star5(250, y + 960, 80, 38)}" fill="#fff" ${O(5)}/><polygon points="${star5(1570, y + 960, 80, 38)}" fill="#fff" ${O(5)}/>`;
    return { title: 'Insida till julkortet', hint: 'Elsa spårar bokstäverna. Klipp ut och limma in i kortet.', svg: insert(40) + insert(1320) };
  },

  myday: () => {
    const panels: [string, string, string, string][] = [
      ['1 · MORGON', '#FFE3C8', '#CDEBFA', 'sun-low'],
      ['2 · DAG', '#BFE6FA', '#EAF6FD', 'sun-high'],
      ['3 · KVÄLL', '#F7C59F', '#C9B6E4', 'sun-set'],
      ['4 · NATT', '#7F88C4', '#AEB4E0', 'moon'],
    ];
    let o = `<defs>${panels.map(([, a, b], i) => `<linearGradient id="md${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs>`;
    panels.forEach(([label, , , sky], i) => {
      const x = 30 + (i % 2) * 900, y = 20 + Math.floor(i / 2) * 1260, w = 860, h = 1220;
      o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="40" fill="url(#md${i})" ${O(7)}/>`;
      if (sky === 'sun-low') o += `<circle cx="${x + 200}" cy="${y + 760}" r="90" fill="${C.window}" ${O(5)}/>`;
      if (sky === 'sun-high') o += `<circle cx="${x + w / 2}" cy="${y + 250}" r="90" fill="${C.window}" ${O(5)}/>`;
      if (sky === 'sun-set') o += `<circle cx="${x + w - 200}" cy="${y + 820}" r="90" fill="#F28C38" ${O(5)}/>`;
      if (sky === 'moon')
        o += `<path d="M${x + 640} ${y + 180} a110 110 0 1 0 90 170 a90 90 0 1 1 -90 -170Z" fill="${C.window}" ${O(5)}/>` +
          [[160, 200], [300, 320], [480, 160], [220, 480], [760, 520]].map(([dx, dy]) => `<polygon points="${star5(x + dx, y + dy, 26, 12)}" fill="#fff"/>`).join('');
      // the castle at the bottom of every panel, and the ground
      o += `<path d="M${x} ${y + h - 180} Q${x + w / 2} ${y + h - 230} ${x + w} ${y + h - 180} V${y + h - 40} Q${x + w} ${y + h} ${x + w - 40} ${y + h} H${x + 40} Q${x} ${y + h} ${x} ${y + h - 40}Z" fill="#fff" stroke="${C.bgLine}" stroke-width="4"/>`;
      o += castleAt(x + w - 330, y + h - 400, 300, 210);
      o += `<rect x="${x + 30}" y="${y + 30}" width="${label.length * 34 + 60}" height="90" rx="45" fill="#fff" ${O(5)}/>` + text(x + 60, y + 95, label, 56, C.navy, 'start');
    });
    return { title: 'Min dag', hint: 'Samma slott på morgonen, dagen, kvällen och natten. Elsa ritar vad hon gör i varje ruta.', svg: o };
  },

  star: () => ({
    title: 'Stjärntornets stjärna',
    hint: 'Färglägg och dekorera. Klipp ut, gör ett hål vid pricken och häng upp med ett snöre.',
    svg:
      `<polygon points="${star5(910, 1240, 980, 470)}" fill="none" stroke="${C.navy}" stroke-width="5" stroke-dasharray="22 14" transform="translate(0 0)"/>` +
      `<polygon points="${star5(910, 1240, 930, 440)}" fill="#fff" ${O(10)}/>` +
      `<polygon points="${star5(910, 1240, 560, 268)}" fill="none" stroke="${C.bgLine}" stroke-width="6" stroke-dasharray="4 18" stroke-linecap="round"/>` +
      `<circle cx="910" cy="420" r="22" fill="#fff" ${O(5)}/>` +
      snowflake(910, 1260, 150, C.ice, 8),
  }),

  crown: () => {
    // three strips, drawn lying down and turned upright to fit the page: two with candles, one plain to lengthen it
    const strip = (candles: number, label: string) => {
      const L = 2460, band = 240, top = 340;
      let o = `<rect x="0" y="${top}" width="${L}" height="${band}" rx="20" fill="#fff" ${O(7)}/>`;
      o += `<path d="M0 ${top - 10} H${L} V${top + band + 10} H0Z" ${CUT}/>`;
      for (let x = 40; x < L - 40; x += 110)
        o += `<path d="M${x} ${top + band / 2} q40 -60 80 0 q-40 60 -80 0Z" fill="${C.pine}" ${O(4)}/>`;
      for (let i = 0; i < candles; i++) {
        const x = 300 + i * ((L - 600) / Math.max(1, candles - 1));
        o += `<rect x="${x - 40}" y="${top - 260}" width="80" height="270" rx="14" fill="#fff" ${O(6)}/>`;
        o += `<path d="M${x} ${top - 270} Q${x - 44} ${top - 330} ${x} ${top - 400} Q${x + 44} ${top - 330} ${x} ${top - 270}Z" fill="#fff" ${O(5)}/>`;
        o += `<path d="M${x - 66} ${top - 270} V${top - 420} H${x + 66} V${top - 270}" ${CUT}/>`;
      }
      if (!candles) o += text(L / 2, top + 150, 'förlängning: klipp till så att kronan passar', 52, C.ink);
      o += text(L - 40, top + band + 70, label, 40, C.ink, 'end', 500);
      return o;
    };
    const place = (x: number, inner: string) => `<g transform="translate(${x} 2520) rotate(-90)">${inner}</g>`;
    return {
      title: 'Luciakrona',
      hint: 'Färglägg lågorna och lingonriset. Klipp ut remsorna, tejpa ihop dem och prova runt huvudet.',
      svg: place(80, strip(4, 'remsa 1')) + place(810, strip(4, 'remsa 2')) + place(1170, strip(0, 'remsa 3')),
    };
  },

  olof: () => {
    const { svg, w, h } = character('olof', { expression: 'glad', hide: ['nose'] });
    // crop the frame to Olof himself (y 100–590), so he fills the page and his nose spot is life-size for the carrots
    const s = 2060 / 490;
    let o = `<g transform="translate(${(910 - (w / 2) * s).toFixed(0)} ${(10 - 100 * s).toFixed(0)}) scale(${s.toFixed(3)})">${svg}</g>`;
    void h;
    for (let i = 0; i < 4; i++) {
      const x = 40 + i * 450, y = 2140;
      o += `<rect x="${x}" y="${y}" width="420" height="340" rx="30" ${CUT}/>`;
      o += `<g transform="translate(${x + 130} ${y + 130}) scale(3.8)">${'<g stroke="#2B2D5C" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M0 -7.5 Q32 -6.25 64 0 Q32 6.25 0 7.5Z" fill="#F28C38"/><path d="M0 0 Q-16 -18 -24 -10 M0 0 Q-20 -2 -26 8 M0 0 Q-12 12 -20 20" stroke="#5E9B5A" stroke-width="7" fill="none"/></g>'}</g>`;
      o += `<path d="M${x + 40} ${y + 290} H${x + 380}" stroke="${C.bgLine}" stroke-width="4"/>`;
      o += text(x + 210, y + 272, 'namn', 32, C.bgLine, 'middle', 500);
    }
    return { title: 'Sätt näsan på Olof', hint: 'Tejpa upp Olof. Klipp ut morötterna och skriv ett namn på varje. Blunda, snurra och sätt dit näsan!', svg: o };
  },

  letters: () => ({
    title: 'Skriv i snön',
    hint: 'Följ bokstäverna med fingret, och skriv dem sedan i saltet, mjölet eller snön.',
    svg:
      trace(910, 780, 'ELSA', 760) +
      [['E', 210], ['L', 650], ['S', 1080], ['A', 1520]].map(([, x]) => `<circle cx="${x}" cy="210" r="18" fill="${C.raspberry}"/>`).join('') +
      trace(910, 1560, 'JUL', 640) +
      trace(910, 2360, 'GRAN', 560) +
      snowflake(120, 1100, 60, C.iceBlue, 8) + snowflake(1700, 1100, 60, C.iceBlue, 8) + snowflake(1720, 1840, 50, C.iceBlue, 8),
  }),

  tags: () => {
    const who = ['elsa', 'anna', 'olof', 'sven', 'mamma', 'pappa'];
    let o = '';
    who.forEach((id, i) => {
      const x = 40 + (i % 2) * 900, y = 30 + Math.floor(i / 2) * 840, w = 840, h = 780;
      o += `<path d="M${x + 120} ${y} H${x + w - 20} Q${x + w} ${y} ${x + w} ${y + 20} V${y + h - 20} Q${x + w} ${y + h} ${x + w - 20} ${y + h} H${x + 120} L${x} ${y + h - 160} V${y + 160}Z" fill="#fff" ${O(7)}/>`;
      o += `<circle cx="${x + 90}" cy="${y + h / 2}" r="30" fill="#fff" ${O(5)}/>`;
      o += `<rect x="${x + 180}" y="${y + 50}" width="${w - 230}" height="${h - 100}" rx="20" fill="none" stroke="${[C.raspberry, C.teal, C.yellow][i % 3]}" stroke-width="10" stroke-dasharray="2 24" stroke-linecap="round"/>`;
      o += pic(face(id), x + 230, y + 90, 240);
      o += text(x + 500, y + 230, 'God jul!', 64, C.raspberry, 'start');
      o += text(x + 230, y + 470, 'TILL:', 54, C.navy, 'start') + `<path d="M${x + 400} ${y + 470} H${x + w - 90}" stroke="${C.bgLine}" stroke-width="5"/>`;
      o += text(x + 230, y + 640, 'FRÅN:', 54, C.navy, 'start') + trace(x + 410, y + 645, 'ELSA', 110, 'start');
    });
    return { title: 'Paketlappar', hint: 'Färglägg, klipp ut och skriv vem paketet är till. Gör ett hål vid den lilla ringen.', svg: o };
  },

  storycards: () => {
    const cats: [string, string, [string, string][]][] = [
      ['VEM?', C.raspberry, [['face:elsa', 'Elsa'], ['face:anna', 'Anna'], ['face:olof', 'Olof'], ['face:sven', 'Sven']]],
      ['VAR?', C.teal, [['castle', 'på slottet'], ['forest', 'i skogen'], ['icon:cabin', 'i stugan'], ['hill', 'i backen']]],
      ['VAD?', C.yellow, [['icon:carrot', 'en morot försvinner'], ['sled', 'en kälke'], ['icon:lantern', 'en lykta i mörkret'], ['icon:gift', 'ett hemligt paket']]],
    ];
    const scene = (k: string): string => {
      if (k.startsWith('face:')) return face(k.slice(5));
      if (k.startsWith('icon:')) return ICONS[k.slice(5) as keyof typeof ICONS]();
      if (k === 'castle') return castleAt(0, 20, 200, 160);
      if (k === 'forest')
        return [[60, 150, 0.8], [140, 160, 0.9], [100, 180, 1]].map(([x, y, s]) =>
          `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -150 L-50 -70 L-30 -70 L-62 0 L62 0 L30 -70 L50 -70Z" fill="${C.pine}" ${O(5)}/></g>`).join('');
      if (k === 'hill')
        return `<path d="M0 170 Q60 60 200 110 V200 H0Z" fill="#fff" ${O(5)}/><g transform="translate(90 112) rotate(14) scale(0.42)">${`<g ${O()}><rect x="-120" y="-56" width="230" height="22" rx="8" fill="#D0614F"/><path d="M-130 0 H110 Q150 0 150 -30" fill="none" stroke-width="12"/></g>`}</g>`;
      if (k === 'sled')
        return `<g transform="translate(100 120) scale(0.62)"><g ${O()}><path d="M-130 0 H110 Q150 0 150 -30 Q150 -48 136 -48" fill="none" stroke-width="12"/><rect x="-120" y="-56" width="230" height="22" rx="8" fill="#D0614F"/><path d="M-90 -34 V-4 M70 -34 V-4" stroke-width="10"/></g></g>`;
      return '';
    };
    let o = '';
    cats.forEach(([label, color, items], c) => {
      items.forEach(([k, name], r) => {
        const x = 30 + c * 600, y = 20 + r * 630, w = 560, h = 600;
        o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="40" fill="#fff" stroke="${C.navy}" stroke-width="7"/>`;
        o += `<path d="M${x + 4} ${y + 120} V${y + 40} Q${x + 4} ${y + 4} ${x + 40} ${y + 4} H${x + w - 40} Q${x + w - 4} ${y + 4} ${x + w - 4} ${y + 40} V${y + 120}Z" fill="${color}"/>`;
        o += text(x + w / 2, y + 92, label, 70, '#fff');
        o += `<rect x="${x + 20}" y="${y + 136}" width="${w - 40}" height="${h - 156}" rx="26" fill="none" stroke="${color}" stroke-width="6"/>`;
        o += pic(scene(k), x + w / 2 - 170, y + 150, 340);
        o += text(x + w / 2, y + 560, name, name.length > 14 ? 38 : 50, C.navy);
      });
    });
    return { title: 'Sagokorten', hint: 'Klipp ut korten. Dra ett kort av varje färg: vem, var och vad? Hitta på en saga tillsammans.', svg: o };
  },

  swabflake: () => {
    const cx = 910, cy = 1200, R = 720;
    let o = `<circle cx="${cx}" cy="${cy}" r="${R + 120}" fill="${C.skyLight}" stroke="${C.bgLine}" stroke-width="4"/>`;
    for (let i = 0; i < 6; i++) {
      const a = ((i * 60 - 90) * Math.PI) / 180;
      const ex = cx + Math.cos(a) * R, ey = cy + Math.sin(a) * R;
      o += `<path d="M${cx} ${cy} L${ex.toFixed(0)} ${ey.toFixed(0)}" ${FOLD}/><circle cx="${ex.toFixed(0)}" cy="${ey.toFixed(0)}" r="22" fill="#fff" stroke="${C.iceBlue}" stroke-width="6"/>`;
      for (const sgn of [-1, 1]) {
        const b = a + (sgn * 50 * Math.PI) / 180;
        const bx = cx + Math.cos(a) * R * 0.6, by = cy + Math.sin(a) * R * 0.6;
        o += `<path d="M${bx.toFixed(0)} ${by.toFixed(0)} l${(Math.cos(b) * 300).toFixed(0)} ${(Math.sin(b) * 300).toFixed(0)}" ${FOLD}/>`;
      }
      const lx = cx + Math.cos(a) * (R + 70), ly = cy + Math.sin(a) * (R + 70);
      o += text(lx, ly + 22, String(i + 1), 64, C.raspberry);
    }
    o += `<circle cx="${cx}" cy="${cy}" r="30" fill="${C.raspberry}"/>`;
    o += text(910, 2400, 'Sex långa armar, och små grenar av halva tops.', 56, C.ink, 'middle', 500);
    return { title: 'Snöflinga av tops', hint: 'Limma en hel tops på varje lång linje, från mitten och ut. Halva tops blir grenar.', svg: o };
  },

  chain: () => {
    let o = '';
    const rows: [string, string][] = [['21', 'olof'], ['22', 'anna'], ['23', 'sven']];
    rows.forEach(([n, who], i) => {
      const y = 60 + i * 400;
      o += `<rect x="60" y="${y}" width="1700" height="300" rx="20" ${CUT}/>`;
      o += `<rect x="90" y="${y + 30}" width="1640" height="240" rx="16" fill="#fff" ${O(6)}/>`;
      for (let x = 140; x < 1700; x += 120) o += `<path d="M${x} ${y + 60} l60 90 l-60 90" fill="none" stroke="${[C.raspberry, C.teal, C.yellow][i]}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>`;
      o += `<circle cx="910" cy="${y + 150}" r="110" fill="#fff" ${O(6)}/>` + text(910, y + 190, n, 120, C.navy);
      o += pic(face(who), 1460, y + 40, 220) + pic(face(who), 160, y + 40, 220);
    });
    o += `<polygon points="${star5(910, 1900, 520, 250)}" fill="#fff" ${O(10)}/>`;
    o += `<polygon points="${star5(910, 1900, 580, 280)}" fill="none" stroke="${C.navy}" stroke-width="5" stroke-dasharray="22 14"/>`;
    o += `<circle cx="910" cy="1420" r="20" fill="#fff" ${O(5)}/>`;
    o += text(910, 1920, '24', 220, C.raspberry) + text(910, 2030, 'JULAFTON', 70, C.navy);
    return { title: 'Väntekedjan', hint: 'Färglägg och klipp ut. Tejpa remsorna till ringar i en kedja, 21, 22, 23, och häng stjärnan sist.', svg: o };
  },

  patterns: () => {
    const R = C.red, W = '#fff';
    const rows: (string | null)[][] = [
      [R, W, R, W, R, W, R, W, R, W, R, W],
      [R, R, W, R, R, W, R, R, W, R, R, W],
      [R, W, W, R, W, W, R, W, W, R, W, W],
      [R, R, W, W, R, R, W, W, R, R, W, W],
      [W, R, R, R, W, R, R, R, W, R, R, R],
      Array(12).fill(null),
      Array(12).fill(null),
    ];
    let o = '';
    rows.forEach((row, r) => {
      const y = 180 + r * 330;
      if (r === 5) o += text(910, y - 130, 'Ditt eget mönster', 60, C.ink);
      o += pic(ICONS.candycane(), 30, y - 110, 220);
      row.forEach((fill, i) => {
        const x = 330 + i * 124;
        o += `<circle cx="${x}" cy="${y}" r="52" fill="${fill ?? '#fff'}" ${O(6)}/>`;
        if (fill === W) o += `<circle cx="${x - 16}" cy="${y - 16}" r="10" fill="${C.snowShade}"/>`;
      });
      o += `<path d="M300 ${y} H1790" stroke="${C.bgLine}" stroke-width="4" stroke-dasharray="6 10" opacity="0.6"/>`;
    });
    return { title: 'Polkagrismönster', hint: 'Trä pärlorna i samma ordning som ett mönster. Rita sedan ett eget mönster längst ner.', svg: o };
  },

  diploma: () => {
    const ids = ['elsa', 'anna', 'olof', 'kristoffer', 'sven', 'mamma', 'pappa'];
    return {
      title: 'Diplom',
      hint: 'Elsa sätter sitt handavtryck i cirkeln. Häng upp diplomet!',
      svg:
        folkFrame(20, 20, 1780, 2500, 60) +
        text(910, 300, 'DIPLOM', 200, C.raspberry) +
        text(910, 440, 'Slottets julhjälpare 2026', 90, C.navy) +
        castleAt(560, 490, 700, 490) +
        trace(910, 1180, 'ELSA', 200) +
        text(910, 1300, 'har hjälpt till att pynta slottet till jul.', 64, C.ink, 'middle', 500) +
        text(910, 1390, 'Tack! Du är en riktig julhjälpare.', 64, C.ink, 'middle', 500) +
        `<circle cx="910" cy="1790" r="300" fill="#fff" stroke="${C.raspberry}" stroke-width="8" stroke-dasharray="20 16"/>` +
        text(910, 1810, 'Handavtryck', 56, C.bgLine) +
        ids.map((id, i) => pic(face(id), 180 + i * 210, 2150, 200)).join('') +
        text(910, 2420, 'Elsa, Anna, Olof, Kristoffer, Sven, Drottningen och Kungen', 44, C.ink, 'middle', 500),
    };
  },
};

export const template = (id: TemplateId): Template => T[id]();
export { starShape };
