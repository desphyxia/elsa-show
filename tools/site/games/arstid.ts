// Årstidsländerna: the four neighbour lands each keep a season (Blomsterslätten spring, Solön summer, Trädlandet
// autumn, Isvidderna winter). Sort things to the land they belong in, then the seasons in turn, the months in order
// and in their season, and the days of the week.
import { pic } from './icons';
import { cap, choose, esc, markAnswer, pick, shellGame, some, type Level, type Round } from './shell';

export const LEVELS: Level[] = [
  { id: 1, name: 'Vilken årstid?' },
  { id: 2, name: 'Årstidernas ordning' },
  { id: 3, name: 'Månaderna' },
  { id: 4, name: 'Månad och årstid' },
  { id: 5, name: 'Veckodagarna' },
];
export const SEASONS = [
  { id: 'var', name: 'våren', is: 'vår', land: 'Blomsterslätten', bg: 'blomsterslatten' },
  { id: 'sommar', name: 'sommaren', is: 'sommar', land: 'Solön', bg: 'solon' },
  { id: 'host', name: 'hösten', is: 'höst', land: 'Trädlandet', bg: 'tradlandet' },
  { id: 'vinter', name: 'vintern', is: 'vinter', land: 'Isvidderna', bg: 'isvidderna' },
];
type Season = (typeof SEASONS)[number];
export const THINGS = [
  { pic: 'tulpan', the: 'tulpanen', s: 'var' }, { pic: 'snodroppe', the: 'snödroppen', s: 'var' }, { pic: 'fagelbo', the: 'fågelboet', s: 'var' },
  { pic: 'badboll', the: 'badbollen', s: 'sommar' }, { pic: 'glass', the: 'glassen', s: 'sommar' }, { pic: 'jordgubbe', the: 'jordgubben', s: 'sommar' },
  { pic: 'solros', the: 'solrosen', s: 'sommar' }, { pic: 'lov', the: 'lövet', s: 'host' }, { pic: 'svamp', the: 'svampen', s: 'host' },
  { pic: 'pumpa', the: 'pumpan', s: 'host' }, { pic: 'appel', the: 'äpplet', s: 'host' }, { pic: 'snogubbe', the: 'snögubben', s: 'vinter' },
  { pic: 'kalke', the: 'kälken', s: 'vinter' }, { pic: 'julgran', the: 'julgranen', s: 'vinter' }, { pic: 'skridsko', the: 'skridskon', s: 'vinter' },
  { pic: 'vantar', the: 'vantarna', s: 'vinter' },
];
export const MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
export const DAYS = ['måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag', 'söndag'];
/** The season a month is in (December–February winter, March–May spring, …). */
export const seasonOfMonth = (m: number) => SEASONS[[3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3][m]];

export const whereLine = (t: (typeof THINGS)[number]) => `I vilket land hör ${t.the} hemma?`;
export const seasonLine = (s: Season) => `Det är ${s.is} på ${s.land}.`;
export const afterSeasonQ = (s: Season) => `Vilken årstid kommer efter ${s.name}?`;
export const afterMonthQ = (m: string) => `Vilken månad kommer efter ${m}?`;
export const monthSeasonQ = (m: string) => `Vilken årstid är det i ${m}?`;
export const afterDayQ = (d: string) => `Vilken dag kommer efter ${d}?`;
export const wordLine = (w: string) => `${cap(w)}.`;
export const MONTH_HINT = 'Säg månaderna i ordning, från januari.';
export const DAY_HINT = 'Säg dagarna i ordning, från måndag.';
export const SEASON_HINT = 'Tänk på hur det ser ut ute då.';

const CSS = `
.g-arstid .gstage { width: min(76dvh, 56vw); }
.g-arstid .gplay { width: min(84dvh, 52vw); }
@media (max-aspect-ratio: 1/1) { .g-arstid .gplay { width: 100%; } }
.lands { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; width: 100%; }
.lands .gchoice { padding: 6px; border-radius: 18px; gap: 2px; font-size: clamp(1rem, .8vw + .8rem, 1.35rem); }
.lands .gchoice img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 12px; display: block; }
.thing svg { width: clamp(110px, 15vw, 180px); filter: drop-shadow(0 8px 10px rgba(0,0,0,.18)); }
.cal { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; max-width: 100%; }
.cal span { background: rgba(255,255,255,.9); border: 2px solid #2B2D5C; border-radius: 10px; padding: 2px 10px; font-weight: 600; font-size: 1rem; }
.cal span.on { background: #2B2D5C; color: #FFFFFF; }
.cal span.q { background: #F2C14E; }
.g-arstid .gchoices.words .gchoice { font-size: clamp(1.4rem, 1.4vw + 1rem, 2.1rem); }
@media (max-height: 520px) { .g-arstid .gplay { width: 54vw; } .lands { grid-template-columns: repeat(4, 1fr); } .lands .gchoice { font-size: .85rem; } .thing svg { width: 80px; } }
`;

export const arstidGame = shellGame({
  id: 'arstid',
  title: 'Årstidsländerna',
  place: 'blomsterslatten',
  levels: LEVELS,
  css: CSS,
  round(level, _n, ctx): Round {
    const lands = (box: HTMLElement, answer: string, api: Parameters<Round['mount']>[2], after: { html: string; lines: string[] }) =>
      choose(box, SEASONS.map((s) => ({ key: s.id, html: `<img alt="" src="${ctx.still(s.bg)}"><span>${cap(s.is)} · ${s.land}</span>`, label: `${s.is}, ${s.land}` })), answer, api, { cls: 'lands', after, hint: () => ({ html: SEASON_HINT, lines: [SEASON_HINT] }) });
    const said = (s: Season) => ({ html: esc(seasonLine(s)), lines: [seasonLine(s)] });
    if (level === 1) {
      const t = pick(THINGS), s = SEASONS.find((x) => x.id === t.s)!;
      return {
        who: 'anna', place: s.bg, where: 'Årstidsländerna',
        html: `I vilket land hör <b>${esc(t.the)}</b> hemma?`,
        lines: [whereLine(t)],
        mount(stage, actions, api) { stage.innerHTML = `<div class="thing">${pic(t.pic)}</div>`; lands(actions, s.id, api, said(s)); },
        reveal(_s, actions) { markAnswer(actions, s.id); return said(s); },
      };
    }
    if (level === 2) {
      const i = Math.floor(Math.random() * 4), s = SEASONS[i], nx = SEASONS[(i + 1) % 4];
      return {
        who: 'anna', place: s.bg, where: s.land,
        html: `Vilken årstid kommer efter <b>${esc(s.name)}</b>?`,
        lines: [afterSeasonQ(s)],
        mount(_stage, actions, api) { lands(actions, nx.id, api, said(nx)); },
        reveal(_s, actions) { markAnswer(actions, nx.id); return said(nx); },
      };
    }
    if (level === 3 || level === 5) {
      const list = level === 3 ? MONTHS : DAYS;
      const i = Math.floor(Math.random() * list.length), w = list[i], nx = list[(i + 1) % list.length];
      const opts = some(list.filter((x) => x !== w), 3, [nx]);
      const q = level === 3 ? afterMonthQ(w) : afterDayQ(w), hint = level === 3 ? MONTH_HINT : DAY_HINT;
      const cal = (show: boolean) => `<div class="cal">${list.map((x, j) => `<span class="${j === i ? 'on' : ''}${show && j === (i + 1) % list.length ? ' q' : ''}">${j === i || show ? cap(x) : '&nbsp;?&nbsp;'}</span>`).join('')}</div>`;
      return {
        who: 'anna', place: seasonOfMonth(level === 3 ? i : new Date().getMonth()).bg, where: 'Almanackan',
        html: `Vilken ${level === 3 ? 'månad' : 'dag'} kommer efter <b>${esc(w)}</b>?`,
        lines: [q],
        mount(stage, actions, api) {
          stage.innerHTML = cal(false);
          choose(actions, opts.map((o) => ({ key: o, html: cap(o) })), nx, api, { cls: 'words', after: { html: `<b>${cap(nx)}</b>`, lines: [wordLine(nx)] }, hint: () => ({ html: hint, lines: [hint] }) });
        },
        reveal(stage, actions) { stage.innerHTML = cal(true); markAnswer(actions, nx); return { html: `<b>${cap(nx)}</b>`, lines: [wordLine(nx)] }; },
      };
    }
    const m = Math.floor(Math.random() * 12), s = seasonOfMonth(m);
    return {
      who: 'anna', place: s.bg, where: 'Almanackan',
      html: `Vilken årstid är det i <b>${MONTHS[m]}</b>?`,
      lines: [monthSeasonQ(MONTHS[m])],
      mount(stage, actions, api) {
        stage.innerHTML = `<div class="cal">${MONTHS.map((x, j) => `<span class="${j === m ? 'on' : ''}">${cap(x)}</span>`).join('')}</div>`;
        lands(actions, s.id, api, said(s));
      },
      reveal(_s, actions) { markAnswer(actions, s.id); return said(s); },
    };
  },
});

export function voiceGroups() {
  return [
    { name: 'Saker och länder', lines: [...THINGS.map(whereLine), ...SEASONS.map(seasonLine), SEASON_HINT] },
    { name: 'Årstiderna', lines: SEASONS.map(afterSeasonQ) },
    { name: 'Månaderna', lines: [...MONTHS.map(afterMonthQ), ...MONTHS.map(monthSeasonQ), ...MONTHS.map(wordLine), MONTH_HINT] },
    { name: 'Veckodagarna', lines: [...DAYS.map(afterDayQ), ...DAYS.map(wordLine), DAY_HINT] },
  ];
}
