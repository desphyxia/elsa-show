// The neighbour lands (docs/world-design.md §3): each a voyage away, each stuck in its own season. Solön is always
// summer, Blomsterslätten always spring, Trädlandet always autumn; Ångöarna and Isvidderna are winter lands of their
// own kind (warm springs and steaming hills; eternal ice where the northern lights begin).
import type { Background } from './index';
import { softGlow } from './christmas';
import { DAY, NIGHT, aurora, clouds, f, hills, line, mound, sky, snowfall, stars, sunOrMoon, type Pal } from './kit';
import { frontSnow, gull, skyLayer } from './places';
import { SUMMER, SUMMER_NIGHT, flowers, summerSky } from './places-land';

const SPRING: Pal = { ...SUMMER, sky: ['#B8E2F8', '#DDF1FB', '#F2FAFE'], snow: '#B8E49A', snowShade: '#A2D684', pine: '#8CD0A0', far: '#D8ECDC' };
const SPRING_NIGHT: Pal = { ...SUMMER_NIGHT, snow: '#6E9A7A' };
const AUTUMN: Pal = { ...SUMMER, sky: ['#B8D4EC', '#E2ECF4', '#F8EEDC'], snow: '#D8B86A', snowShade: '#C8A458', pine: '#5E9A78', far: '#E0D2C0', water: ['#6EA8CF', '#9CC6E0'] };
const AUTUMN_NIGHT: Pal = { ...NIGHT, snow: '#7A6A5A', snowShade: '#6A5A4E', far: '#6E6A98' };
const LEAVES = (n: boolean) => (n ? ['#A8584E', '#B8784A', '#B89A4E', '#8E5A62'] : ['#D9453C', '#EE9B3A', '#F2C14E', '#C8704F']);

const sea = (p: Pal, t: number, span: number, y0: number, y1 = 1000) => {
  let o = `<rect x="-200" y="${y0}" width="${span + 400}" height="${1300 - y0}" fill="${p.water[0]}" ${line(p)}/>`;
  for (let y = y0 + 30; y < y1; y += 44) for (let x = -160 + ((y / 44) % 2) * 120; x < span + 200; x += 240) o += `<path d="M${f(x + 18 * Math.sin(t * 0.6 + y))} ${y} q18 -10 36 0 q18 10 36 0" fill="none" stroke="${p.water[1]}" stroke-width="4" stroke-linecap="round"/>`;
  return o;
};
const ground = (p: Pal, span: number, y: number, fill = p.snow) => `<path d="M-200 ${y} Q${span / 2} ${y - 20} ${span + 200} ${y} V1300 H-200Z" fill="${fill}" ${line(p)}/>`;

// Solön: the island where it is always summer: warm sand, turquoise water, hills covered in flowers, a lemonade
// stand under a striped awning with a jug and glasses, beach balls, a sunhat on a post (Olof's dream), palm-like
// leafy trees, and a sailing boat on the horizon.
function sunIsland(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const sand = n ? '#C9A88E' : '#F8E4A8';
  const palm = (x: number, base: number, s: number) => `<g transform="translate(${x} ${base}) scale(${s})" ${line(p, 3 / s)}><path d="M-10 0 Q-30 -200 10 -400 L30 -400 Q0 -200 14 0Z" fill="#C99A6B"/>` +
    [-160, -100, -30, 40, 110, 170].map((a) => `<path d="M20 -400 Q${f(20 + Math.cos((a * Math.PI) / 180) * 120)} ${f(-460 - Math.sin(((a + 90) * Math.PI) / 180) * 40)} ${f(20 + Math.cos((a * Math.PI) / 180) * 220)} ${f(-380 + Math.abs(a) * 0.4)} Q${f(20 + Math.cos((a * Math.PI) / 180) * 120)} ${f(-410)} 20 -400Z" fill="${n ? '#4F8C7E' : '#6DBE8C'}"/>`).join('') + `</g>`;
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: n ? 1 : 0.4,
    layers: [
      summerSky(p, `${id}-sky`, [600, 180]),
      { depth: 0.12, draw: (t, span) => sea(p, t, span, 640, 820) + `<g ${line(p)}><path d="M1900 ${f(640 + 4 * Math.sin(t))} h120 q-10 20 -60 20 q-50 0 -60 -20Z" fill="#FFFFFF"/><path d="M1960 ${f(640 + 4 * Math.sin(t))} V520 L2020 620Z" fill="#F4A6B8"/></g>` + gull(1200, 300, 1) },
      { depth: 0.4, draw: (_t, span) => hills(p, span, 700, 60, n ? '#5E8A6E' : '#A8D98A', 701, 700) + flowers(span, 680, 800, 5, 70) + palm(400, 760, 0.9) + palm(2200, 760, 1) },
      {
        depth: 0.75,
        draw: (_t, span) => {
          let o = ground(p, span, 860, sand);
          // the lemonade stand
          o += `<g ${line(p)}><rect x="1200" y="700" width="420" height="160" fill="#FFF9EF"/><path d="M1180 540 H1640 L1620 600 H1200Z" fill="#F2C14E"/>` + [0, 1, 2, 3, 4].map((k) => `<path d="M${1210 + k * 90} 540 l-4 60" stroke="#FFFFFF" stroke-width="20" stroke-opacity="0.9"/>`).join('') + `<path d="M1200 600 V700 M1620 600 V700" stroke="#C99A6B" stroke-width="10"/>` +
            `<path d="M1300 700 V640 Q1330 620 1360 640 V700Z" fill="#FFF3A8" opacity="0.9"/><circle cx="1330" cy="660" r="10" fill="#F2D24E"/></g>` + [1420, 1480, 1540].map((x) => `<rect x="${x - 14}" y="660" width="28" height="40" rx="4" fill="#FFF3A8" ${line(p, 2)}/>`).join('') + `<text x="1410" y="800" font-family="Georgia, serif" font-size="44" fill="#D9577A" text-anchor="middle">Lemonad</text>`;
          // Olof's sunhat on a post
          o += `<path d="M2000 860 V700" stroke="#C99A6B" stroke-width="10"/><g ${line(p, 2.5)}><ellipse cx="2000" cy="700" rx="80" ry="20" fill="#F2D27A"/><path d="M1956 700 q44 -80 88 0Z" fill="#F2D27A"/><path d="M1962 690 q38 10 76 0" stroke="#D9577A" stroke-width="8" fill="none"/></g>`;
          return o;
        },
      },
      { depth: 1, draw: (_t, span) => ground(p, span, 940, sand) + `<g ${line(p)}><circle cx="700" cy="1000" r="50" fill="#FFFFFF"/><path d="M650 1000 a50 50 0 0 1 50 -50 v100 a50 50 0 0 1 -50 -50Z" fill="#5FA8D6"/></g>` + [300, 1100, 1900].map((x) => `<path d="M${x} 1100 q10 -10 20 0" stroke="#D8C088" stroke-width="4" fill="none"/>`).join('') },
    ],
  };
}
/** A tall polder mill as on Blomsterslätten (a different mill from Väderkvarnen): dark green, white sails. */
function polderMill(p: Pal, t: number, x: number, base: number, s: number): string {
  const body = p.night ? '#3E6A5A' : '#3F8F6E';
  let sails = '';
  for (let k = 0; k < 4; k++) {
    const r = t * 0.3 + (k * Math.PI) / 2, c = Math.cos(r), si = Math.sin(r);
    sails += `<path d="M0 -420 L${f(c * 260)} ${f(-420 + si * 260)}" stroke="#5A4A52" stroke-width="10"/><path d="M${f(c * 40 - si * 4)} ${f(-420 + si * 40 + c * 4)} L${f(c * 260 - si * 4)} ${f(-420 + si * 260 + c * 4)} L${f(c * 260 - si * 50)} ${f(-420 + si * 260 + c * 50)} L${f(c * 60 - si * 50)} ${f(-420 + si * 60 + c * 50)}Z" fill="#FFF9EF"/>`;
  }
  return `<g transform="translate(${x} ${base}) scale(${s})" ${line(p, 3 / s)}><path d="M-110 0 L-60 -400 H60 L110 0Z" fill="${body}"/><path d="M-130 -150 H130" stroke="#5A4A52" stroke-width="14"/><path d="M-70 -400 Q0 -500 70 -400Z" fill="#5A4A52"/>` +
    `<rect x="-20" y="-300" width="40" height="56" rx="8" fill="${p.window}"/><path d="M-30 0 V-80 Q0 -110 30 -80 V0Z" fill="#FFFFFF"/>` + sails + `<circle cx="0" cy="-420" r="16" fill="#5A4A52"/></g>`;
}
// Blomsterslätten: the flat land where it is always spring: stripes of tulips in every colour running to the
// horizon, a straight canal with a little arched bridge and a flat boat loaded with flower bulbs and round cheeses,
// tall green polder mills turning, and lambs in the grass.
function tulipLand(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const tulip = (x: number, y: number, c: string, s: number) => `<path d="M${x} ${y} v${-30 * s}" stroke="${n ? '#4E8C70' : '#5EA86E'}" stroke-width="${3 * s}"/><path d="M${x - 8 * s} ${y - 30 * s} q0 ${-16 * s} ${8 * s} ${-16 * s} q${8 * s} 0 ${8 * s} ${16 * s} q${-8 * s} ${8 * s} ${-16 * s} 0Z" fill="${c}"/>`;
  const stripes = ['#D9453C', '#F2C14E', '#F4A6B8', '#B9A2D8', '#EE9B3A', '#FFFFFF'];
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: n ? 1 : 0.4,
    layers: [
      summerSky(p, `${id}-sky`, [2200, 180]),
      { depth: 0.12, draw: (t, span) => ground(p, span, 640) + polderMill(p, t, 300, 660, 0.4) + polderMill(p, t + 2, 1500, 650, 0.35) + polderMill(p, t + 4, 2400, 660, 0.42) },
      {
        depth: 0.4,
        draw: (_t, span) => {
          let o = '';
          for (let i = 0; i < 6; i++) { const y0 = 660 + i * 34, c = stripes[i % stripes.length]; o += `<rect x="-200" y="${y0}" width="${span + 400}" height="30" fill="${n ? '#5E7A6A' : '#9ED68A'}"/>`; for (let x = -180 + (i % 2) * 20; x < span + 200; x += 40) o += tulip(x, y0 + 28, c, 0.6 + i * 0.1); }
          return o;
        },
      },
      {
        depth: 0.75,
        draw: (t, span) => {
          let o = ground(p, span, 870) + `<rect x="-200" y="870" width="${span + 400}" height="60" fill="${p.water[0]}" ${line(p)}/><path d="M-200 884 H${span + 200}" stroke="${p.water[1]}" stroke-width="5"/>`;
          o += `<g ${line(p)}><path d="M1100 900 Q1250 780 1400 900" fill="none" stroke="#C99A6B" stroke-width="22"/><path d="M1100 870 Q1250 760 1400 870" fill="none" stroke="#FFFFFF" stroke-width="6"/></g>`;
          const bx = 500 + 40 * Math.sin(t * 0.1);
          o += `<g ${line(p)}><path d="M${f(bx - 200)} 880 H${f(bx + 200)} L${f(bx + 170)} 920 H${f(bx - 170)}Z" fill="#8A5A3B"/>` + [-120, -60, 0].map((dx) => `<ellipse cx="${f(bx + dx)}" cy="866" rx="26" ry="16" fill="#F2C14E"/>`).join('') + [60, 110, 150].map((dx) => `<circle cx="${f(bx + dx)}" cy="866" r="14" fill="#C99A6B"/>`).join('') + `</g>`;
          o += polderMill(p, t, 2100, 880, 1);
          return o;
        },
      },
      {
        depth: 1,
        draw: (_t, span) => ground(p, span, 950) + flowers(span, 980, 1250, 23, 40) +
          [700, 1700].map((x) => `<g ${line(p)}><ellipse cx="${x}" cy="1010" rx="60" ry="40" fill="#FFFFFF"/><ellipse cx="${x + 60}" cy="990" rx="24" ry="20" fill="#5A4A52"/><path d="M${x - 30} 1044 v26 M${x + 30} 1044 v26" stroke="#5A4A52" stroke-width="8"/></g>`).join(''),
      },
    ],
  };
}
// Trädlandet: the endless forest that is always autumn: trees in red, orange and gold, tree houses up in the big
// trunks joined by rope bridges, lanterns, ladders, leaves drifting down, a moose wandering along the path.
function treeLand(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const L = LEAVES(n);
  const crown = (x: number, y: number, r: number, i: number) => `<g ${line(p)}>` + [[-0.6, 0.1], [0.6, 0.1], [0, -0.4], [0, 0.3]].map(([dx, dy], k) => `<circle cx="${f(x + dx * r)}" cy="${f(y + dy * r)}" r="${f(r * 0.7)}" fill="${L[(i + k) % L.length]}"/>`).join('') + `</g>`;
  const trunk = (x: number, w: number) => `<path d="M${x - w / 2} 1300 L${x - w / 2 + 14} 100 H${x + w / 2 - 14} L${x + w / 2} 1300Z" fill="${n ? '#5E4A58' : '#8A5A3B'}" ${line(p)}/>`;
  const treeHouse = (x: number, y: number, col: string) => `<g ${line(p)}><rect x="${x - 120}" y="${y}" width="240" height="20" fill="#B08868"/><rect x="${x - 90}" y="${y - 140}" width="180" height="140" fill="${col}"/><path d="M${x - 110} ${y - 140} L${x} ${y - 230} L${x + 110} ${y - 140}Z" fill="#6B4A33"/><rect x="${x - 20}" y="${y - 90}" width="40" height="40" rx="6" fill="${p.window}"/></g>` + (n ? softGlow(x, y - 70, 100, '#F6C945', 0.45) : '');
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: n ? 1 : 0.5,
    layers: [
      { depth: 0.02, draw: (t, span) => sky(p, `${id}-sky`, span) + (n ? stars(t, span, 300, 30) : '') + sunOrMoon(p, 1300, 200) + clouds(p, span, 14) },
      { depth: 0.2, draw: (_t, span) => Array.from({ length: 22 }, (_, i) => crown(-100 + i * 130, 560 + (i % 3) * 30, 90, i)).join('') + `<rect x="-200" y="640" width="${span + 400}" height="700" fill="${n ? '#4A3A48' : '#C8A070'}" opacity="0.5"/>` },
      {
        depth: 0.6,
        draw: (t) => {
          let o = trunk(300, 140) + trunk(1200, 160) + trunk(2200, 150);
          o += `<path d="M380 420 Q750 500 1120 420" fill="none" stroke="#8A6A4E" stroke-width="6"/><path d="M380 450 Q750 530 1120 450" fill="none" stroke="#B08868" stroke-width="12"/>` + Array.from({ length: 12 }, (_, i) => { const u = (i + 0.5) / 12, x = 380 + u * 740, y = 450 + 80 * Math.sin(u * Math.PI) * 0.95; return `<path d="M${f(x)} ${f(y)} V${f(y - 30)}" stroke="#8A6A4E" stroke-width="3"/>`; }).join('');
          o += `<path d="M1280 520 Q1700 600 2120 520" fill="none" stroke="#B08868" stroke-width="12"/><path d="M1280 490 Q1700 570 2120 490" fill="none" stroke="#8A6A4E" stroke-width="6"/>`;
          o += treeHouse(300, 460, '#F2C14E') + treeHouse(1200, 420, '#3FB0A8') + treeHouse(2200, 540, '#D9577A');
          o += crown(300, -40, 230, 0) + crown(1200, -60, 250, 1) + crown(2200, 0, 230, 2);
          o += `<path d="M1260 440 V860 M1310 440 V860" stroke="#B08868" stroke-width="8"/>` + Array.from({ length: 8 }, (_, i) => `<path d="M1260 ${480 + i * 50} H1310" stroke="#B08868" stroke-width="6"/>`).join('');
          o += Array.from({ length: 14 }, (_, i) => { const u = (t * 0.06 + i / 14) % 1; const x = (i * 211) % 2600, y = -50 + u * 1000; return `<path d="M${f(x + 30 * Math.sin(u * 8 + i))} ${f(y)} q8 -10 16 0 q-8 10 -16 0Z" fill="${L[i % L.length]}" transform="rotate(${f(u * 360)} ${f(x)} ${f(y)})"/>`; }).join('');
          return o;
        },
      },
      {
        depth: 0.85,
        draw: (_t, span) => {
          let o = ground(p, span, 870) + `<path d="M600 880 Q1200 860 1800 880 L2000 1000 H400Z" fill="${n ? '#6A5A4E' : '#C8A458'}" opacity="0.6"/>`;
          // the moose on the path
          const mx = 1700, my = 880;
          o += `<g ${line(p)}><rect x="${mx - 120}" y="${my - 200}" width="220" height="110" rx="40" fill="${n ? '#5E4A48' : '#7A5A44'}"/><path d="M${mx - 100} ${my - 100} V${my} M${mx - 60} ${my - 100} V${my} M${mx + 40} ${my - 100} V${my} M${mx + 80} ${my - 100} V${my}" stroke="${n ? '#5E4A48' : '#7A5A44'}" stroke-width="18" stroke-linecap="round"/>` +
            `<path d="M${mx + 80} ${my - 190} Q${mx + 140} ${my - 260} ${mx + 190} ${my - 220} Q${mx + 220} ${my - 170} ${mx + 180} ${my - 150} Q${mx + 130} ${my - 150} ${mx + 100} ${my - 160}Z" fill="${n ? '#5E4A48' : '#7A5A44'}"/>` +
            `<path d="M${mx + 140} ${my - 250} q-30 -40 -80 -40 q20 10 10 30 q20 -10 30 10 M${mx + 160} ${my - 250} q30 -40 80 -40 q-20 10 -10 30 q-20 -10 -30 10" fill="#E0C49A"/></g><circle cx="${mx + 170}" cy="${my - 210}" r="5" fill="#3A3440"/>`;
          return o;
        },
      },
      { depth: 1, draw: (_t, span) => ground(p, span, 950) + Array.from({ length: 40 }, (_, i) => `<path d="M${(i * 173) % (span + 200) - 100} ${980 + (i * 61) % 280} q10 -12 20 0 q-10 12 -20 0Z" fill="${L[i % L.length]}"/>`).join('') },
    ],
  };
}
// Ångöarna: the green islands of the west, warm in the middle of winter: rounded green hills with snow in their
// hollows, puffing steam from vents, a warm spring pool steaming in the snow with stone edges and a wooden ladder,
// a little bath house, and puffins on the rocks.
function steamIslands(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const green = n ? '#4E8C70' : '#8CCB8A';
  const steam = (t: number, x: number, y: number, s: number) => Array.from({ length: 6 }, (_, i) => { const u = (t * 0.2 + i / 6) % 1; return `<circle cx="${f(x + 30 * s * Math.sin(u * 5 + i))}" cy="${f(y - u * 300 * s)}" r="${f((20 + 50 * u) * s)}" fill="#FFFFFF" opacity="${f(0.6 * (1 - u))}"/>`; }).join('');
  const puffin = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})" ${line(p, 2.5 / s)}><ellipse cx="0" cy="-40" rx="26" ry="40" fill="#3A3440"/><ellipse cx="4" cy="-30" rx="16" ry="28" fill="#FFFFFF"/><circle cx="6" cy="-80" r="20" fill="#3A3440"/><circle cx="12" cy="-82" r="12" fill="#FFFFFF"/><path d="M22 -84 l26 8 l-26 10Z" fill="#EE9B3A"/><circle cx="14" cy="-84" r="3" fill="#3A3440"/><path d="M-8 0 h12 M8 0 h12" stroke="#EE9B3A" stroke-width="6"/></g>`;
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: 1,
    layers: [
      skyLayer(p, `${id}-sky`, [1800, 200]),
      { depth: 0.12, draw: (t, span) => sea(p, t, span, 640, 760) + [400, 1300, 2300].map((x) => `<path d="M${x - 220} 680 Q${x} 520 ${x + 220} 680Z" fill="${green}" ${line(p)}/><path d="M${x - 60} 590 q60 -30 120 0" stroke="${p.snow}" stroke-width="12" fill="none" stroke-linecap="round"/>`).join('') + steam(t, 1300, 560, 0.6) },
      {
        depth: 0.55,
        draw: (t, span) => {
          let o = `<path d="M-200 860 Q200 560 700 600 Q1100 640 1300 760 Q1700 520 2200 560 Q2600 600 ${span + 200} 760 V1300 H-200Z" fill="${green}" ${line(p)}/>` + `<path d="M500 640 q150 -40 300 10 M1800 580 q200 -30 380 20" stroke="${p.snow}" stroke-width="18" fill="none" stroke-linecap="round"/>`;
          o += steam(t, 900, 700, 1) + steam(t + 2, 2000, 640, 1.2);
          o += `<g ${line(p)}><rect x="2100" y="720" width="240" height="150" fill="${n ? '#8E3F4E' : '#C8453C'}"/><path d="M2080 730 L2220 650 L2360 730Z" fill="${p.snow}"/><rect x="2200" y="780" width="44" height="90" fill="#6B4A33"/></g>`;
          return o;
        },
      },
      {
        depth: 0.85,
        draw: (t, span) => {
          let o = ground(p, span, 880) + `<ellipse cx="1200" cy="910" rx="420" ry="62" fill="${p.rock}" ${line(p)}/><ellipse cx="1200" cy="910" rx="370" ry="46" fill="${n ? '#4A8CB8' : '#7FD0E0'}" ${line(p)}/>` + steam(t, 1100, 900, 1.1) + steam(t + 1.5, 1320, 910, 1);
          o += `<path d="M1520 940 L1560 820 M1580 940 L1620 820" stroke="#B08868" stroke-width="10"/>` + [860, 890, 920].map((y) => `<path d="M${1560 - (y - 820) * 0.33} ${y} H${1620 - (y - 820) * 0.33}" stroke="#B08868" stroke-width="6"/>`).join('');
          o += `<path d="M100 900 Q120 820 220 810 Q320 820 330 900Z" fill="${p.rock}" ${line(p)}/>` + puffin(170, 820, 0.9) + puffin(260, 816, 0.8);
          return o;
        },
      },
      { depth: 1, draw: (t, span) => ground(p, span, 1000) + snowfall(t, span, 10, 0.7) },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 90) },
    ],
  };
}
// Isvidderna: the far north of eternal ice: a white plain to the horizon, blue pressure ridges and tall ice spires,
// the low sun, and at the horizon the place where the northern lights rise out of the ice (faintly even by day, in
// full flow at night). Elsa's magic feels most at home here: ice crystals hang sparkling in the air.
function iceFields(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const ice = n ? '#9FC3EE' : '#CFEFFC', ice2 = n ? '#7FB0E6' : '#9BD9F7';
  const spire = (x: number, base: number, h: number, w: number) => `<path d="M${x - w / 2} ${base} L${x - w / 6} ${base - h} L${x + w / 8} ${base - h * 0.8} L${x + w / 2} ${base}Z" fill="${ice}" ${line(p)}/><path d="M${x - w / 6} ${base - h} L${x} ${base}" stroke="#FFFFFF" stroke-width="6" opacity="0.8"/>`;
  const sparkle = (t: number) => Array.from({ length: 16 }, (_, i) => { const a = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); const x = (i * 337) % 2600, y = 120 + (i * 151) % 600, r = 4 + 6 * a; return `<path d="M${x} ${f(y - r)} L${f(x + r * 0.3)} ${f(y - r * 0.3)} L${f(x + r)} ${y} L${f(x + r * 0.3)} ${f(y + r * 0.3)} L${x} ${f(y + r)} L${f(x - r * 0.3)} ${f(y + r * 0.3)} L${f(x - r)} ${y} L${f(x - r * 0.3)} ${f(y - r * 0.3)}Z" fill="#FFFFFF" opacity="${f(0.3 + 0.7 * a)}"/>`; }).join('');
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: 1,
    layers: [
      {
        depth: 0.02,
        draw: (t, span) => {
          let o = sky(p, `${id}-sky`, span) + (n ? stars(t, span, 700, 120) : sunOrMoon(p, 2100, 560));
          // the northern lights rising out of the ice at the horizon, in a fan
          o += `<g opacity="${n ? 1 : 0.35}">` + aurora(t, span) + Array.from({ length: 7 }, (_, i) => { const a = -60 + i * 20 + 6 * Math.sin(t * 0.3 + i); const r = (a * Math.PI) / 180; return `<path d="M1300 640 L${f(1300 + Math.sin(r) * 900)} ${f(640 - Math.cos(r) * 700)}" stroke="${['#7FE0B8', '#B49BEA', '#9BE7D2'][i % 3]}" stroke-width="80" stroke-linecap="round" opacity="0.18"/>`; }).join('') + `</g>`;
          return o + softGlow(1300, 640, 200, '#9BE7D2', n ? 0.5 : 0.25);
        },
      },
      { depth: 0.15, draw: (_t, span) => `<rect x="-200" y="640" width="${span + 400}" height="700" fill="${p.snow}" ${line(p)}/>` + spire(400, 660, 160, 80) + spire(900, 660, 220, 90) + spire(2000, 660, 180, 80) + spire(2500, 660, 140, 70) },
      {
        depth: 0.55,
        draw: (t, span) => {
          let o = `<path d="M-200 820 L100 700 L300 760 L600 640 L900 780 Q1300 800 1700 780 L1900 660 L2100 740 L2400 620 L${span + 200} 760 V1300 H-200Z" fill="${ice2}" ${line(p)}/>`;
          o += `<path d="M100 700 L300 760 L600 640 M1900 660 L2100 740 L2400 620" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linejoin="round"/>`;
          o += spire(500, 800, 420, 140) + spire(2200, 800, 360, 120) + `<rect x="-200" y="820" width="${span + 400}" height="500" fill="${p.snow}" ${line(p)}/>`;
          return o + sparkle(t);
        },
      },
      { depth: 1, draw: (t, span) => ground(p, span, 930) + `<path d="M300 1000 l60 -10 M900 1040 l80 -12 M1700 990 l70 -10" stroke="${ice2}" stroke-width="6" stroke-linecap="round"/>` + snowfall(t, span, 20, 0.85) },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 90) },
      frontSnow(p),
    ],
  };
}

export const WORLD: Background[] = [
  sunIsland(SUMMER, 'solon', 'Solön'), sunIsland(SUMMER_NIGHT, 'solon-night', 'Solön på kvällen'),
  tulipLand(SPRING, 'blomsterslatten', 'Blomsterslätten'), tulipLand(SPRING_NIGHT, 'blomsterslatten-night', 'Blomsterslätten på kvällen'),
  treeLand(AUTUMN, 'tradlandet', 'Trädlandet'), treeLand(AUTUMN_NIGHT, 'tradlandet-night', 'Trädlandet på kvällen'),
  steamIslands(DAY, 'angoarna', 'Ångöarna'), steamIslands(NIGHT, 'angoarna-night', 'Ångöarna på kvällen'),
  iceFields(DAY, 'isvidderna', 'Isvidderna'), iceFields(NIGHT, 'isvidderna-night', 'Isvidderna på kvällen'),
];
