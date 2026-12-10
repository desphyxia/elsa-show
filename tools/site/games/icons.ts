// Small flat pictures for the games (things, animals, candy, coins, clothes, weather), all drawn in a 100×100 box
// with the show's navy outline. pic(name) gives an <svg>; animals also come young (pic('ko', true) is a calf).
const N = '#2B2D5C';
const O = `stroke="${N}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const T = `stroke="${N}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (inner: string, label = '') => `<svg viewBox="0 0 100 100"${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}>${inner}</svg>`;
const star = (cx: number, cy: number, r: number, fill = '#F2C14E') => {
  const p = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; return `${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`; });
  return `<path d="M${p.join(' L')}Z" fill="${fill}" ${O}/>`;
};
const heart = (cx: number, cy: number, s: number, fill: string) =>
  `<path d="M${cx} ${cy + s * 0.9} C${cx - s * 1.4} ${cy} ${cx - s} ${cy - s} ${cx} ${cy - s * 0.35} C${cx + s} ${cy - s} ${cx + s * 1.4} ${cy} ${cx} ${cy + s * 0.9}Z" fill="${fill}" ${O}/>`;
const gran = (x: number, y: number, s = 1, fill = '#3E8E6A') =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-5" y="34" width="10" height="12" fill="#8B5E3C" ${O}/><path d="M0 -40 L20 -10 H10 L26 16 H12 L30 38 H-30 L-12 16 H-26 L-10 -10 H-20Z" fill="${fill}" ${O}/></g>`;
const flake = (cx: number, cy: number, r: number, w = 3) =>
  `<g stroke="#5BA8D8" stroke-width="${w}" stroke-linecap="round">${[0, 60, 120].map((a) => `<path transform="rotate(${a} ${cx} ${cy})" d="M${cx} ${cy - r}V${cy + r}M${cx - r * 0.3} ${cy - r * 0.75}L${cx} ${cy - r * 0.5}L${cx + r * 0.3} ${cy - r * 0.75}M${cx - r * 0.3} ${cy + r * 0.75}L${cx} ${cy + r * 0.5}L${cx + r * 0.3} ${cy + r * 0.75}"/>`).join('')}</g>`;
const cloud = (dark = false) => `<path d="M24 62 a14 14 0 0 1 4-27 a18 18 0 0 1 34-6 a14 14 0 0 1 20 13 a11 11 0 0 1-2 20Z" fill="${dark ? '#B9C3D6' : '#FFFFFF'}" ${O}/>`;

// ---------------------------------------------------------------- animals (side view, facing right)
type Kind = 'ko' | 'gris' | 'far' | 'hast' | 'get' | 'katt' | 'hona' | 'anka';
function animal(kind: Kind, young: boolean): string {
  if (kind === 'hona' || kind === 'anka') {
    if (young) return `<ellipse cx="48" cy="62" rx="20" ry="17" fill="#FFE066" ${O}/><circle cx="64" cy="44" r="13" fill="#FFE066" ${O}/><circle cx="67" cy="41" r="2.4" fill="${N}"/>` +
      (kind === 'anka' ? `<path d="M75 44 q11 0 12 4 q-6 3-13 1Z" fill="#F28C28" ${T}/>` : `<path d="M76 42 l8 3 l-8 3Z" fill="#F28C28" ${T}/>`) +
      `<path d="M42 79 v9 M54 79 v9" stroke="#F28C28" stroke-width="3.5" stroke-linecap="round"/>`;
    const hen = kind === 'hona';
    return `<path d="M22 50 q-10 -14 -2 -24 q8 8 12 18Z" fill="${hen ? '#FFFFFF' : '#FFFFFF'}" ${O}/><ellipse cx="46" cy="58" rx="27" ry="19" fill="#FFFFFF" ${O}/>` +
      `<path d="M34 56 q12 12 26 0" fill="none" ${T}/><circle cx="72" cy="36" r="12" fill="#FFFFFF" ${O}/><circle cx="75" cy="33" r="2.4" fill="${N}"/>` +
      (hen ? `<path d="M64 26 q2 -9 6 -3 q3 -7 6 0 q4 -5 5 3Z" fill="#E5484D" ${T}/><path d="M83 36 l9 3 l-9 3Z" fill="#F2C14E" ${T}/><path d="M80 44 q2 7 -3 7 q-2-4 0-7Z" fill="#E5484D" ${T}/>`
        : `<path d="M82 35 q13 0 14 5 q-7 4 -15 2Z" fill="#F28C28" ${T}/>`) +
      `<path d="M40 76 v12 M54 76 v12" stroke="#F28C28" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  const C: Record<string, { body: string; head: string }> = {
    ko: { body: '#FFFFFF', head: '#FFFFFF' }, gris: { body: '#F7B5C5', head: '#F7B5C5' }, far: { body: '#F5F1E8', head: '#4A4458' },
    hast: { body: '#A8683A', head: '#A8683A' }, get: { body: '#E9DDC7', head: '#E9DDC7' }, katt: { body: '#F2A65A', head: '#F2A65A' },
  };
  const { body, head } = C[kind];
  const cat = kind === 'katt';
  // young: a bigger head on a smaller body with longer legs
  const hr = young ? 15 : 12, by = young ? 52 : 54, brx = cat ? 22 : young ? 20 : 28, bry = cat ? 13 : young ? 13 : 17;
  const legTop = by + bry - 4, legBot = 90;
  const legs = (cat ? [30, 36, 52, 58] : young ? [32, 38, 52, 58] : [24, 32, 54, 62]).map((x) => `<rect x="${x}" y="${legTop}" width="6" height="${legBot - legTop}" rx="2" fill="${kind === 'ko' || kind === 'far' ? '#4A4458' : body}" ${T}/>`).join('');
  const hx = cat ? 70 : young ? 66 : 76, hy = cat ? 44 : by - 14;
  let o = '';
  // tail
  if (kind === 'gris') o += `<path d="M${45 - brx} ${by - 2} q-8 -4 -6 -10 q4 -4 6 2" fill="none" ${O}/>`;
  else if (kind === 'hast') o += `<path d="M${45 - brx + 2} ${by - 6} q-14 8 -10 30" fill="none" stroke="#4A2E1C" stroke-width="7" stroke-linecap="round"/>`;
  else if (cat) o += `<path d="M${48 - brx} ${by} q-14 -6 -10 -28" fill="none" stroke="${N}" stroke-width="9" stroke-linecap="round"/><path d="M${48 - brx} ${by} q-14 -6 -10 -28" fill="none" stroke="${body}" stroke-width="4" stroke-linecap="round"/>`;
  else o += `<path d="M${45 - brx + 2} ${by - 4} q-8 10 -6 22" fill="none" ${O}/>`;
  o += legs;
  if (kind === 'far') o += [[-18, -6], [-6, -12], [8, -12], [18, -6], [-14, 6], [0, 8], [14, 6]].map(([dx, dy]) => `<circle cx="${45 + dx * (brx / 28)}" cy="${by + dy * (bry / 17)}" r="${young ? 8 : 10}" fill="${body}" ${O}/>`).join('');
  else o += `<ellipse cx="${cat ? 48 : 45}" cy="${by}" rx="${brx}" ry="${bry}" fill="${body}" ${O}/>`;
  if (kind === 'ko') o += `<ellipse cx="38" cy="${by - 4}" rx="7" ry="5" fill="#2B2D5C"/><ellipse cx="54" cy="${by + 5}" rx="6" ry="4" fill="#2B2D5C"/>`;
  // head
  if (kind === 'hast') {
    o += `<path d="M${hx - 12} ${hy + 14} L${hx - 2} ${hy - 12}" stroke="${N}" stroke-width="17" stroke-linecap="round"/><path d="M${hx - 12} ${hy + 14} L${hx - 2} ${hy - 12}" stroke="${body}" stroke-width="11" stroke-linecap="round"/>` +
      `<ellipse cx="${hx + 4}" cy="${hy - 6}" rx="${hr + 3}" ry="${hr - 3}" transform="rotate(25 ${hx + 4} ${hy - 6})" fill="${head}" ${O}/><path d="M${hx - 6} ${hy - 20} l3 -9 l5 8" fill="${head}" ${T}/>` +
      `<path d="M${hx - 8} ${hy - 16} q-10 10 -14 28" fill="none" stroke="#4A2E1C" stroke-width="5" stroke-linecap="round"/><circle cx="${hx + 2}" cy="${hy - 10}" r="2.4" fill="${N}"/>`;
    return o;
  }
  o += `<circle cx="${hx}" cy="${hy}" r="${hr}" fill="${head}" ${O}/>`;
  if (kind === 'ko') o += `<path d="M${hx - 8} ${hy - hr + 2} l-4 -7 M${hx + 5} ${hy - hr + 1} l3 -7" ${O}/><ellipse cx="${hx + 6}" cy="${hy + 6}" rx="${hr * 0.6}" ry="${hr * 0.42}" fill="#F7B5C5" ${T}/>`;
  if (kind === 'gris') o += `<path d="M${hx - 8} ${hy - hr + 3} l-2 -9 l9 5Z" fill="${head}" ${T}/><ellipse cx="${hx + hr - 1}" cy="${hy + 3}" rx="5" ry="6" fill="#F28FA8" ${T}/><circle cx="${hx + hr - 2}" cy="${hy + 1}" r="1.2" fill="${N}"/><circle cx="${hx + hr - 2}" cy="${hy + 5}" r="1.2" fill="${N}"/>`;
  if (kind === 'far') o += `<ellipse cx="${hx - hr}" cy="${hy - 2}" rx="7" ry="3.5" fill="${head}" ${T}/>`;
  if (kind === 'get') o += `<path d="M${hx - 4} ${hy - hr + 1} q-6 -12 -14 -10" fill="none" stroke="#8B7355" stroke-width="4" stroke-linecap="round"/><path d="M${hx + 4} ${hy + hr - 2} l-2 9 l6 -5Z" fill="#C9B896" ${T}/>`;
  if (cat) o += `<path d="M${hx - 10} ${hy - 7} l-1 -12 l9 7Z M${hx + 10} ${hy - 7} l1 -12 l-9 7Z" fill="${head}" ${T}/><path d="M${hx + 4} ${hy + 4} h12 M${hx + 4} ${hy + 7} l11 3 M${hx - 4} ${hy + 4} h-12" ${T}/>`;
  o += `<circle cx="${hx + (cat ? 4 : 3)}" cy="${hy - 3}" r="2.4" fill="${kind === 'far' ? '#FFFFFF' : N}"/>`;
  if (cat) o += `<circle cx="${hx - 4}" cy="${hy - 3}" r="2.4" fill="${N}"/>`;
  return o;
}

const D: Record<string, string> = {
  // ---- candy
  klubba: `<path d="M50 52 V94" stroke="${N}" stroke-width="9" stroke-linecap="round"/><path d="M50 52 V94" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="36" r="28" fill="#F48FB1" ${O}/><path d="M50 36 m0 -3 a3 3 0 1 1 -3 4 a8 8 0 1 1 10 -9 a14 14 0 1 1 -18 15" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>`,
  kola: `<path d="M30 50 L12 36 V64Z M70 50 L88 36 V64Z" fill="#F2C14E" ${O}/><rect x="28" y="36" width="44" height="28" rx="10" fill="#B9733C" ${O}/><path d="M38 44 q12 6 24 0" fill="none" stroke="#E7B583" stroke-width="3" stroke-linecap="round"/>`,
  polkagris: `<rect x="38" y="8" width="24" height="84" rx="12" fill="#FFFFFF" ${O}/>${[18, 32, 46, 60, 74].map((y) => `<path d="M40 ${y + 8} L60 ${y - 2}" stroke="#E5484D" stroke-width="6" stroke-linecap="round"/>`).join('')}<rect x="38" y="8" width="24" height="84" rx="12" fill="none" ${O}/>`,
  choklad: `<rect x="22" y="20" width="56" height="60" rx="6" fill="#6B3E26" ${O}/><path d="M50 22 V78 M24 40 H76 M24 60 H76" stroke="#4A2A18" stroke-width="3"/><path d="M28 26 h16" stroke="#8D5A3C" stroke-width="3" stroke-linecap="round"/>`,
  lakrits: `<path d="M50 50 m0 -4 a4 4 0 1 1 -4 5 a10 10 0 1 1 13 -11 a17 17 0 1 1 -23 18 a24 24 0 1 1 30 -27" fill="none" stroke="${N}" stroke-width="11" stroke-linecap="round"/><path d="M50 50 m0 -4 a4 4 0 1 1 -4 5 a10 10 0 1 1 13 -11 a17 17 0 1 1 -23 18 a24 24 0 1 1 30 -27" fill="none" stroke="#2A2A2E" stroke-width="6" stroke-linecap="round"/>`,
  gelehjarta: `${heart(50, 52, 30, '#E5484D')}<path d="M32 40 q4 -8 12 -6" fill="none" stroke="#FFB3B8" stroke-width="4" stroke-linecap="round"/>`,
  karamell: `<path d="M30 50 L12 34 L16 50 L12 66Z M70 50 L88 34 L84 50 L88 66Z" fill="#7FC8F8" ${O}/><circle cx="50" cy="50" r="22" fill="#7FC8F8" ${O}/><path d="M40 42 q6 -6 14 -4" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>`,
  marsipangris: `<ellipse cx="48" cy="58" rx="30" ry="24" fill="#F7B5C5" ${O}/><path d="M30 38 l-4 -12 l12 6Z M60 36 l6 -11 l4 12Z" fill="#F7B5C5" ${T}/><ellipse cx="74" cy="60" rx="9" ry="10" fill="#F28FA8" ${T}/><circle cx="72" cy="57" r="1.6" fill="${N}"/><circle cx="72" cy="63" r="1.6" fill="${N}"/><circle cx="58" cy="48" r="2.6" fill="${N}"/><path d="M20 58 q-8 -2 -6 -8" fill="none" ${T}/>`,
  // ---- bakery
  bulle: `<circle cx="50" cy="52" r="34" fill="#D9934E" ${O}/><path d="M50 52 m0 -3 a3 3 0 1 1 -3 4 a9 9 0 1 1 12 -10 a16 16 0 1 1 -22 16 a23 23 0 1 1 30 -24" fill="none" stroke="#8B4B22" stroke-width="5" stroke-linecap="round"/><g fill="#FFFFFF">${[[38, 30], [62, 36], [70, 60], [34, 68], [52, 76], [28, 46]].map(([x, y]) => `<rect x="${x}" y="${y}" width="4" height="3" rx="1"/>`).join('')}</g>`,
  // ---- things
  sol: `<g stroke="#F2A93B" stroke-width="6" stroke-linecap="round">${Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45} 50 50)" d="M50 8 V18"/>`).join('')}</g><circle cx="50" cy="50" r="24" fill="#F2C14E" ${O}/>`,
  mane: `<path d="M62 12 a40 40 0 1 0 22 70 a32 32 0 1 1 -22 -70Z" fill="#F7E08A" ${O}/>`,
  stjarna: star(50, 52, 40),
  fisk: `<path d="M18 50 L4 34 V66Z" fill="#5BA8D8" ${O}/><path d="M16 50 C30 26 70 22 92 50 C70 78 30 74 16 50Z" fill="#7FC8F8" ${O}/><circle cx="74" cy="46" r="3.5" fill="${N}"/><path d="M48 38 q8 12 0 24" fill="none" ${T}/>`,
  bat: `<path d="M50 14 V62" ${O}/><path d="M53 18 L80 56 H53Z" fill="#FFFFFF" ${O}/><path d="M47 26 L26 56 H47Z" fill="#FDECF1" ${O}/><path d="M10 64 H90 L78 84 H22Z" fill="#D9577A" ${O}/>`,
  hus: `<rect x="20" y="46" width="60" height="44" fill="#F7B5C5" ${O}/><path d="M12 48 L50 14 L88 48Z" fill="#D9577A" ${O}/><rect x="42" y="64" width="16" height="26" fill="#8B5E3C" ${O}/><rect x="26" y="56" width="12" height="12" fill="#FFF4C2" ${T}/><rect x="62" y="56" width="12" height="12" fill="#FFF4C2" ${T}/>`,
  gran: gran(50, 50),
  appel: `<path d="M50 28 C30 16 10 34 18 60 C24 80 38 90 50 84 C62 90 76 80 82 60 C90 34 70 16 50 28Z" fill="#E5484D" ${O}/><path d="M50 28 q0 -12 6 -18" fill="none" ${O}/><path d="M54 20 q14 -10 22 0 q-12 8 -22 0Z" fill="#5BBF7A" ${T}/>`,
  glass: `<path d="M32 50 L50 94 L68 50Z" fill="#E7B583" ${O}/><path d="M38 60 L62 60 M42 70 L58 70" stroke="#B9733C" stroke-width="2"/><circle cx="50" cy="38" r="20" fill="#F7B5C5" ${O}/><circle cx="50" cy="16" r="5" fill="#E5484D" ${T}/>`,
  hjarta: heart(50, 52, 32, '#E5484D'),
  nyckel: `<circle cx="30" cy="50" r="16" fill="#F2C14E" ${O}/><circle cx="30" cy="50" r="6" fill="#FFFFFF" ${T}/><path d="M46 50 H90 M80 50 V62 M68 50 V60" stroke="${N}" stroke-width="9" stroke-linecap="round"/><path d="M46 50 H90 M80 50 V62 M68 50 V60" stroke="#F2C14E" stroke-width="4" stroke-linecap="round"/>`,
  snoflinga: `<circle cx="50" cy="50" r="44" fill="#E3F3FC"/>${flake(50, 50, 38, 5)}`,
  snogubbe: `<circle cx="50" cy="72" r="22" fill="#FFFFFF" ${O}/><circle cx="50" cy="38" r="16" fill="#FFFFFF" ${O}/><path d="M50 40 l14 3 l-14 3Z" fill="#F28C28" ${T}/><circle cx="45" cy="34" r="2.2" fill="${N}"/><circle cx="54" cy="34" r="2.2" fill="${N}"/><path d="M36 24 h28 l-4 -14 h-20Z" fill="#2B2D5C"/><circle cx="50" cy="66" r="2.4" fill="${N}"/><circle cx="50" cy="76" r="2.4" fill="${N}"/>`,
  kalke: `<path d="M10 70 H84 q10 0 8 -10" fill="none" stroke="${N}" stroke-width="5" stroke-linecap="round"/><path d="M22 70 V56 M70 70 V56" ${O}/><rect x="14" y="44" width="68" height="12" rx="4" fill="#C0392B" ${O}/>`,
  julgran: `${gran(50, 50)}${star(50, 12, 10)}<circle cx="42" cy="44" r="4" fill="#E5484D" ${T}/><circle cx="58" cy="62" r="4" fill="#F2C14E" ${T}/><circle cx="38" cy="74" r="4" fill="#7FC8F8" ${T}/><circle cx="62" cy="80" r="4" fill="#E5484D" ${T}/>`,
  skridsko: `<path d="M20 22 H48 L50 54 L82 60 Q90 62 88 70 H20Z" fill="#FFFFFF" ${O}/><path d="M24 22 v6 M32 22 v6 M40 22 v6" ${T}/><path d="M14 84 H90 q4 0 4 -4" fill="none" stroke="${N}" stroke-width="5" stroke-linecap="round"/><path d="M30 70 V84 M74 70 V84" ${O}/>`,
  tulpan: `<path d="M50 52 V94" stroke="#3E8E6A" stroke-width="5" stroke-linecap="round"/><path d="M50 84 q-20 -4 -22 -24 q18 4 22 24Z" fill="#5BBF7A" ${T}/><path d="M30 18 L38 30 L50 14 L62 30 L70 18 V44 Q70 58 50 58 Q30 58 30 44Z" fill="#E5484D" ${O}/>`,
  snodroppe: `<path d="M50 30 V94" stroke="#3E8E6A" stroke-width="4" stroke-linecap="round"/><path d="M50 30 q14 -10 18 4" fill="none" stroke="#3E8E6A" stroke-width="4" stroke-linecap="round"/><path d="M68 34 q-12 8 -6 30 q6 6 12 0 q6 -22 -6 -30Z" fill="#FFFFFF" ${O}/><path d="M40 94 q-4 -30 8 -44 q-2 30 2 44Z" fill="#5BBF7A" ${T}/>`,
  fagelbo: `<ellipse cx="50" cy="56" rx="22" ry="12" fill="#BFE3F7" ${T}/><ellipse cx="42" cy="52" rx="7" ry="9" fill="#BFE3F7" ${T}/><ellipse cx="57" cy="52" rx="7" ry="9" fill="#BFE3F7" ${T}/><path d="M14 56 Q50 98 86 56 Q50 70 14 56Z" fill="#A8683A" ${O}/><path d="M24 66 h12 M60 70 h14 M40 76 h18" stroke="#6B3E26" stroke-width="2.5" stroke-linecap="round"/>`,
  solros: `<path d="M50 50 V96" stroke="#3E8E6A" stroke-width="5" stroke-linecap="round"/>${Array.from({ length: 12 }, (_, i) => `<ellipse transform="rotate(${i * 30} 50 40)" cx="50" cy="16" rx="7" ry="13" fill="#F2C14E" ${T}/>`).join('')}<circle cx="50" cy="40" r="14" fill="#6B3E26" ${O}/>`,
  badboll: `<circle cx="50" cy="50" r="38" fill="#FFFFFF" ${O}/><path d="M50 12 C30 30 30 70 50 88 C42 70 42 30 50 12Z" fill="#E5484D"/><path d="M50 12 C70 30 70 70 50 88 C58 70 58 30 50 12Z" fill="#3B82C4"/><path d="M14 40 Q50 52 86 40" fill="none" stroke="#F2C14E" stroke-width="7"/><circle cx="50" cy="50" r="38" fill="none" ${O}/>`,
  jordgubbe: `<path d="M50 30 C26 26 16 44 26 64 C34 80 46 92 50 92 C54 92 66 80 74 64 C84 44 74 26 50 30Z" fill="#E5484D" ${O}/><path d="M34 30 L42 22 L50 30 L58 22 L66 30 Q50 38 34 30Z" fill="#5BBF7A" ${T}/><g fill="#FFF4C2">${[[40, 46], [56, 48], [48, 60], [36, 62], [62, 64], [50, 76]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.6" ry="2.6"/>`).join('')}</g>`,
  lov: `<path d="M50 92 V62" stroke="#8B5E3C" stroke-width="4" stroke-linecap="round"/><path d="M50 64 L22 54 L30 46 L14 34 L30 30 L28 14 L42 22 L50 6 L58 22 L72 14 L70 30 L86 34 L70 46 L78 54Z" fill="#F28C28" ${O}/><path d="M50 62 V22 M50 46 L34 34 M50 46 L66 34" stroke="#C0642A" stroke-width="2" stroke-linecap="round"/>`,
  svamp: `<path d="M40 54 Q38 80 34 88 H66 Q62 80 60 54Z" fill="#FFF8EA" ${O}/><path d="M12 56 Q14 16 50 14 Q86 16 88 56Z" fill="#E5484D" ${O}/><circle cx="34" cy="34" r="5" fill="#FFFFFF"/><circle cx="58" cy="26" r="4" fill="#FFFFFF"/><circle cx="70" cy="44" r="5" fill="#FFFFFF"/><circle cx="46" cy="46" r="3.5" fill="#FFFFFF"/>`,
  pumpa: `<path d="M50 28 q-2 -12 6 -18" fill="none" stroke="#3E8E6A" stroke-width="5" stroke-linecap="round"/><ellipse cx="30" cy="58" rx="20" ry="28" fill="#F28C28" ${O}/><ellipse cx="70" cy="58" rx="20" ry="28" fill="#F28C28" ${O}/><ellipse cx="50" cy="58" rx="18" ry="30" fill="#F7A24A" ${O}/>`,
  // ---- weather
  moln: `<g transform="translate(0 6)">${cloud()}</g>`,
  regn: `${cloud(true)}<g stroke="#3B82C4" stroke-width="5" stroke-linecap="round"><path d="M32 72 l-4 10 M50 72 l-4 10 M68 72 l-4 10 M41 86 l-3 7 M59 86 l-3 7"/></g>`,
  sno: `${cloud(true)}${flake(32, 80, 7, 2.5)}${flake(52, 86, 7, 2.5)}${flake(72, 78, 7, 2.5)}`,
  blast: `<g fill="none" stroke="#5A8FC2" stroke-width="5" stroke-linecap="round"><path d="M10 36 H62 a10 10 0 1 0 -10 -10"/><path d="M10 54 H78 a10 10 0 1 1 -10 10"/><path d="M18 72 H50"/></g><path d="M80 30 q10 -10 14 2 q-8 10 -14 -2Z" fill="#F28C28" ${T}/>`,
  // ---- clothes
  vinterjacka: `<path d="M34 14 L18 22 L8 70 L22 72 L26 46 L28 90 H72 L74 46 L78 72 L92 70 L82 22 L66 14 Q50 24 34 14Z" fill="#3B82C4" ${O}/><path d="M50 22 V90" ${T}/><path d="M28 88 H72" stroke="#FFFFFF" stroke-width="5"/><path d="M34 14 Q50 26 66 14" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/><circle cx="44" cy="40" r="2.2" fill="${N}"/><circle cx="44" cy="56" r="2.2" fill="${N}"/>`,
  regnjacka: `<path d="M34 16 L18 24 L8 70 L22 72 L26 48 L28 90 H72 L74 48 L78 72 L92 70 L82 24 L66 16 Q50 26 34 16Z" fill="#F2C14E" ${O}/><path d="M36 16 Q50 2 64 16 Q50 24 36 16Z" fill="#F2C14E" ${O}/><path d="M50 24 V90" ${T}/><circle cx="56" cy="40" r="2.4" fill="${N}"/><circle cx="56" cy="56" r="2.4" fill="${N}"/><circle cx="56" cy="72" r="2.4" fill="${N}"/>`,
  mossa: `<path d="M16 70 Q16 22 50 22 Q84 22 84 70Z" fill="#D9577A" ${O}/><rect x="12" y="64" width="76" height="16" rx="6" fill="#F7B5C5" ${O}/><circle cx="50" cy="16" r="10" fill="#FFFFFF" ${O}/><path d="M34 34 v28 M50 30 v32 M66 34 v28" stroke="#B8435F" stroke-width="3"/>`,
  vantar: `<path d="M18 86 V50 Q18 30 32 30 Q40 30 40 42 V36 Q44 30 48 36 V86Z" fill="#E5484D" ${O}/><path d="M18 78 H48" stroke="#FFFFFF" stroke-width="5"/><path d="M52 86 V50 Q52 30 66 30 Q74 30 74 42 V36 Q78 30 82 36 V86Z" fill="#E5484D" ${O}/><path d="M52 78 H82" stroke="#FFFFFF" stroke-width="5"/>`,
  halsduk: `<path d="M18 30 Q50 46 82 30 L82 44 Q50 60 18 44Z" fill="#5BBF7A" ${O}/><path d="M60 46 L66 92 H50 L46 50Z" fill="#5BBF7A" ${O}/><path d="M30 38 v8 M44 42 v8 M58 42 v8 M72 38 v8 M50 70 h14" stroke="#FFFFFF" stroke-width="4"/>`,
  stovlar: `<path d="M14 18 H38 V70 H50 Q54 70 54 78 V86 H14Z" fill="#3E8E6A" ${O}/><path d="M50 18 H74 V70 H86 Q90 70 90 78 V86 H50 Z" fill="#3E8E6A" ${O}/><path d="M14 26 H38 M50 26 H74" stroke="#FFFFFF" stroke-width="4"/>`,
  paraply: `<path d="M50 50 V84 q0 8 -8 8 q-6 0 -6 -6" fill="none" stroke="${N}" stroke-width="5" stroke-linecap="round"/><path d="M8 50 Q10 12 50 10 Q90 12 92 50 Q85 44 78 50 Q71 44 64 50 Q57 44 50 50 Q43 44 36 50 Q29 44 22 50 Q15 44 8 50Z" fill="#9B5DE5" ${O}/><path d="M50 10 Q38 30 36 50 M50 10 Q62 30 64 50" fill="none" ${T}/>`,
  solhatt: `<ellipse cx="50" cy="62" rx="44" ry="14" fill="#F7D774" ${O}/><path d="M26 60 Q26 26 50 26 Q74 26 74 60Z" fill="#F7D774" ${O}/><path d="M27 52 Q50 60 73 52" fill="none" stroke="#E5484D" stroke-width="6"/>`,
  shorts: `<path d="M22 18 H78 L86 82 H58 L50 44 L42 82 H14Z" fill="#7FC8F8" ${O}/><path d="M22 28 H78" stroke="#FFFFFF" stroke-width="4"/>`,
  sandaler: `<ellipse cx="30" cy="56" rx="14" ry="32" fill="#E7B583" ${O}/><path d="M18 40 Q30 50 42 40 M18 64 Q30 72 42 64" fill="none" stroke="#B9733C" stroke-width="5" stroke-linecap="round"/><ellipse cx="70" cy="56" rx="14" ry="32" fill="#E7B583" ${O}/><path d="M58 40 Q70 50 82 40 M58 64 Q70 72 82 64" fill="none" stroke="#B9733C" stroke-width="5" stroke-linecap="round"/>`,
  ttroja: `<path d="M34 16 L12 28 L20 46 L30 42 V88 H70 V42 L80 46 L88 28 L66 16 Q50 28 34 16Z" fill="#F48FB1" ${O}/>${star(50, 56, 10, '#FFFFFF')}`,
  solglasogon: `<path d="M8 40 H92" ${O}/><path d="M12 40 H44 Q44 66 28 66 Q12 66 12 40Z M56 40 H88 Q88 66 72 66 Q56 66 56 40Z" fill="#2B2D5C" ${O}/><path d="M20 46 q4 -2 8 0 M64 46 q4 -2 8 0" stroke="#7FC8F8" stroke-width="3" stroke-linecap="round"/>`,
};

const ANIMALS: Record<string, [Kind, boolean]> = {
  ko: ['ko', false], kalv: ['ko', true], gris: ['gris', false], kulting: ['gris', true], far: ['far', false], lamm: ['far', true],
  hast: ['hast', false], fol: ['hast', true], get: ['get', false], killing: ['get', true], katt: ['katt', false], kattunge: ['katt', true],
  hona: ['hona', false], kyckling: ['hona', true], anka: ['anka', false], ankunge: ['anka', true],
};

/** A picture by name (see D and ANIMALS), as an <svg>. */
export function pic(name: string, label = ''): string {
  const a = ANIMALS[name];
  return svg(a ? animal(a[0], a[1]) : D[name] ?? '', label);
}
export const PICS = [...Object.keys(D), ...Object.keys(ANIMALS)];

// ---------------------------------------------------------------- coins
export const COIN_R: Record<number, number> = { 1: 30, 2: 33, 5: 37, 10: 41 };
/** A Swedish coin (1, 5 or 10 kronor), as an <svg>. */
export function coin(v: number): string {
  const r = COIN_R[v] ?? 32;
  const fill = v === 1 ? '#D7DCE3' : '#E8C25A', ring = v === 1 ? '#AEB6C2' : '#C9A040';
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${v} ${v === 1 ? 'krona' : 'kronor'}"><circle cx="50" cy="50" r="${r}" fill="${fill}" ${O}/><circle cx="50" cy="50" r="${r - 6}" fill="none" stroke="${ring}" stroke-width="2.5"/><text x="50" y="${v === 10 ? 58 : 60}" text-anchor="middle" font-size="${v === 10 ? 30 : 34}" font-weight="700" fill="${N}" font-family="Fredoka, 'Trebuchet MS', sans-serif">${v}</text><text x="50" y="${50 + r - 12}" text-anchor="middle" font-size="9" font-weight="700" fill="${N}" font-family="Fredoka, 'Trebuchet MS', sans-serif">KR</text></svg>`;
}
export { star as starPath, heart as heartPath, gran as granPath, flake as flakePath };
