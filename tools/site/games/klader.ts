// Klädkammaren: what the weather is, dressing Anna for it, reading the thermometer (plus and minus degrees), and
// choosing clothes for how warm it is.
import { numberWord } from './common';
import { pic } from './icons';
import { character } from './kit';
import { cap, choose, esc, markAnswer, pick, shellGame, some, sfx, speak, type Level, type Round } from './shell';

export const LEVELS: Level[] = [
  { id: 1, name: 'Vädret' },
  { id: 2, name: 'Klä Anna' },
  { id: 3, name: 'Termometern' },
  { id: 4, name: 'Klä efter termometern' },
];
export const WEATHER = [
  { id: 'sol', is: 'Solen skiner.', short: 'när solen skiner' },
  { id: 'regn', is: 'Det regnar.', short: 'när det regnar' },
  { id: 'sno', is: 'Det snöar.', short: 'när det snöar' },
  { id: 'blast', is: 'Det blåser.', short: 'när det blåser' },
];
export const CLOTHES = [
  { id: 'vinterjacka', the: 'Vinterjackan' }, { id: 'mossa', the: 'Mössan' }, { id: 'vantar', the: 'Vantarna' },
  { id: 'halsduk', the: 'Halsduken' }, { id: 'regnjacka', the: 'Regnjackan' }, { id: 'stovlar', the: 'Stövlarna' },
  { id: 'paraply', the: 'Paraplyet' }, { id: 'solhatt', the: 'Solhatten' }, { id: 'shorts', the: 'Shortsen' },
  { id: 'sandaler', the: 'Sandalerna' }, { id: 'ttroja', the: 'T-tröjan' }, { id: 'solglasogon', the: 'Solglasögonen' },
];
/** For each weather Anna dresses for: what she must wear, and what is fine but not needed. */
export const DRESS: Record<string, { need: string[]; may: string[] }> = {
  sno: { need: ['vinterjacka', 'mossa', 'vantar'], may: ['halsduk', 'stovlar'] },
  regn: { need: ['regnjacka', 'stovlar'], may: ['paraply', 'mossa'] },
  sol: { need: ['solhatt', 'shorts', 'sandaler'], may: ['ttroja', 'solglasogon'] },
};
export const WEATHER_Q = 'Hur är vädret?';
export const dressQ = (w: (typeof WEATHER)[number]) => `${w.is} Vad ska Anna ha på sig?`;
export const DRESSED = 'Nu kan Anna gå ut!';
export const MISSING = 'Anna behöver något mer.';
export const NOT_THIS = 'Något passar inte i det här vädret. Ta av det.';
export const clothLine = (c: (typeof CLOTHES)[number]) => `${c.the}.`;
export const READY = 'Klar';

// ---------------------------------------------------------------- thermometer
export const TEMPS = [-20, -15, -10, -5, 0, 5, 10, 15, 20, 25];
export const tempLine = (t: number) => (t === 0 ? 'Det är noll grader.' : `Det är ${numberWord(Math.abs(t))} ${t < 0 ? 'minusgrader' : 'plusgrader'}.`);
export const TEMP_Q = 'Hur varmt är det?';
export const TEMP_HINT = 'Under nollan är det minusgrader. Över nollan är det plusgrader.';
export const OUTFITS = [
  { id: 'kallt', pics: ['vinterjacka', 'mossa', 'vantar'], label: 'Vinterkläder', line: 'Det är kallt. Då behöver Anna vinterjacka, mössa och vantar.' },
  { id: 'svalt', pics: ['regnjacka', 'halsduk', 'stovlar'], label: 'Jacka och stövlar', line: 'Det är lite svalt. Då räcker det med en jacka.' },
  { id: 'varmt', pics: ['ttroja', 'shorts', 'sandaler'], label: 'Sommarkläder', line: 'Det är varmt. Då kan Anna ha t-tröja och shorts.' },
];
export const outfitFor = (t: number) => OUTFITS[t <= 0 ? 0 : t < 20 ? 1 : 2];
export const OUTFIT_Q = 'Titta på termometern. Vad ska Anna ha på sig?';
const fmt = (t: number) => (t > 0 ? `+${t}°` : t < 0 ? `−${-t}°` : '0°');

function thermometer(t: number): string {
  const y = (v: number) => 250 - (v + 25) * 4.4; // −25 … +30
  let ticks = '';
  for (let v = -20; v <= 25; v += 5) ticks += `<path d="M62 ${y(v)} h${v % 10 ? 10 : 16}" stroke="#2B2D5C" stroke-width="2.5"/><text x="${v % 10 ? 80 : 86}" y="${y(v) + 6}" ${v === 0 ? 'font-weight="700"' : ''}>${fmt(v)}</text>`;
  return `<svg class="thermo" viewBox="0 0 160 300" role="img" aria-label="Termometer"><rect x="30" y="${y(30) - 6}" width="34" height="${y(-25) - y(30) + 12}" rx="17" fill="#FFFFFF" stroke="#2B2D5C" stroke-width="3"/>` +
    `<path d="M24 ${y(0)} h48" stroke="#2B2D5C" stroke-width="2" stroke-dasharray="4 3"/>${ticks}` +
    `<rect x="40" y="${y(t)}" width="14" height="${270 - y(t)}" rx="7" fill="#E5484D"/><circle cx="47" cy="272" r="20" fill="#E5484D" stroke="#2B2D5C" stroke-width="3"/></svg>`;
}

const CSS = `
.g-klader .gstage { width: min(84dvh, 60vw); }
.g-klader .wbig svg { width: clamp(150px, 22vw, 260px); filter: drop-shadow(0 8px 10px rgba(0,0,0,.18)); }
.g-klader .dress { display: flex; align-items: flex-end; gap: clamp(8px, 2vw, 24px); }
.g-klader .dress .w svg { width: clamp(80px, 11vw, 130px); }
.g-klader .dress .anna { width: clamp(120px, 16vw, 200px); }
.g-klader .worn { display: flex; flex-wrap: wrap; gap: 6px; max-width: clamp(150px, 22vw, 300px); min-height: 80px; align-content: flex-end;
  background: rgba(255,255,255,.8); border: 3px dashed #2B2D5C; border-radius: 18px; padding: 8px; }
.g-klader .worn button, .g-klader .rack button { background: #FFFFFF; border: 3px solid #2B2D5C; border-radius: 14px; padding: 4px; cursor: pointer; }
.g-klader .worn svg, .g-klader .rack svg { width: clamp(52px, 7vw, 80px); display: block; }
.g-klader .rack { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.g-klader .rack button.on { opacity: .3; }
.g-klader .ready { font: 600 clamp(1.2rem, 1vw + 1rem, 1.7rem) Fredoka, sans-serif; background: #3FA56F; color: #FFFFFF; border: 3px solid #2B2D5C; border-radius: 16px; padding: 6px 22px; cursor: pointer; }
.g-klader .thermo { height: min(46dvh, 340px); }
.g-klader .thermo text { font: 600 17px Fredoka, sans-serif; fill: #2B2D5C; }
.g-klader .outfit { display: flex; gap: 2px; }
.g-klader .outfit svg { width: clamp(44px, 6vw, 70px); }
.g-klader .gchoices.temps .gchoice { font-size: clamp(1.6rem, 1.6vw + 1rem, 2.4rem); min-width: 3.5em; }
`;

export const kladerGame = shellGame({
  id: 'klader',
  title: 'Klädkammaren',
  place: 'kladkammaren',
  levels: LEVELS,
  css: CSS,
  round(level): Round {
    const base = { who: 'anna', place: 'kladkammaren', where: 'Klädkammaren' };
    if (level === 1) {
      const w = pick(WEATHER);
      return {
        ...base,
        html: WEATHER_Q,
        lines: [WEATHER_Q],
        mount(stage, actions, api) {
          stage.innerHTML = `<div class="wbig">${pic(w.id)}</div>`;
          choose(actions, WEATHER.map((o) => ({ key: o.id, html: esc(o.is) })), w.id, api, { cls: 'words', after: { html: `<b>${esc(w.is)}</b>`, lines: [w.is] } });
        },
        reveal(_s, actions) { markAnswer(actions, w.id); return { html: `<b>${esc(w.is)}</b>`, lines: [w.is] }; },
      };
    }
    if (level === 2) {
      const wid = pick(Object.keys(DRESS)), w = WEATHER.find((x) => x.id === wid)!, d = DRESS[w.id];
      const rack = some(CLOTHES, 8, CLOTHES.filter((c) => d.need.includes(c.id)));
      const on = new Set<string>();
      const draw = (stage: HTMLElement, show = false) => {
        if (show) { on.clear(); d.need.forEach((x) => on.add(x)); }
        stage.innerHTML = `<div class="dress"><div class="w">${pic(w.id)}</div><div class="anna">${character('anna', 'glad')}</div>` +
          `<div class="worn" aria-label="Anna har på sig">${[...on].map((id) => `<button data-off="${id}" aria-label="${CLOTHES.find((c) => c.id === id)!.the}">${pic(id)}</button>`).join('')}</div></div>`;
      };
      return {
        ...base,
        html: `${esc(w.is)} Vad ska Anna ha på sig?`,
        lines: [dressQ(w)],
        preload: [DRESSED, MISSING, NOT_THIS, ...rack.map(clothLine)],
        tries: 4,
        mount(stage, actions, api) {
          draw(stage);
          actions.innerHTML = `<div class="rack">${rack.map((c) => `<button data-on="${c.id}" aria-label="${c.the}">${pic(c.id)}</button>`).join('')}</div><button class="ready">${READY}</button>`;
          const sync = () => actions.querySelectorAll<HTMLButtonElement>('[data-on]').forEach((b) => b.classList.toggle('on', on.has(b.dataset.on!)));
          const toggle = (id: string) => {
            if (on.has(id)) on.delete(id); else { on.add(id); speak([clothLine(CLOTHES.find((c) => c.id === id)!)]); }
            sfx.pop(); draw(stage); sync();
          };
          stage.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-off]'); if (b && !api.done()) toggle(b.dataset.off!); }, { signal: api.signal });
          actions.addEventListener('click', (e) => {
            if (api.done()) return;
            const b = (e.target as Element).closest<HTMLElement>('[data-on]');
            if (b) { toggle(b.dataset.on!); return; }
            if (!(e.target as Element).closest('.ready')) return;
            if ([...on].some((id) => !d.need.includes(id) && !d.may.includes(id))) api.wrong({ html: NOT_THIS, lines: [NOT_THIS] });
            else if (d.need.some((id) => !on.has(id))) api.wrong({ html: MISSING, lines: [MISSING] });
            else api.right({ html: `<b>${DRESSED}</b>`, lines: [DRESSED] });
          }, { signal: api.signal });
        },
        reveal(stage, actions) {
          draw(stage, true);
          actions.querySelectorAll<HTMLButtonElement>('button').forEach((b) => { b.disabled = true; b.classList.toggle('on', on.has(b.dataset.on ?? '')); });
          return { html: `<b>${DRESSED}</b>`, lines: [DRESSED] };
        },
      };
    }
    if (level === 3) {
      const t = pick(TEMPS);
      const opts = some(TEMPS.filter((x) => Math.abs(x - t) <= 15), 3, [t]);
      if (t !== 0 && TEMPS.includes(-t) && !opts.includes(-t)) opts[opts.findIndex((x) => x !== t)] = -t; // the sign is the point
      const said = { html: `<b>${fmt(t)}</b> ${esc(tempLine(t))}`, lines: [tempLine(t)] };
      return {
        ...base,
        html: TEMP_Q,
        lines: [TEMP_Q],
        preload: [TEMP_HINT, tempLine(t)],
        mount(stage, actions, api) {
          stage.innerHTML = thermometer(t);
          choose(actions, opts.map((x) => ({ key: String(x), html: fmt(x), label: tempLine(x) })), String(t), api, { cls: 'temps', after: said, hint: () => ({ html: TEMP_HINT, lines: [TEMP_HINT] }) });
        },
        reveal(_s, actions) { markAnswer(actions, String(t)); return said; },
      };
    }
    const t = pick(TEMPS), o = outfitFor(t);
    const said = { html: esc(o.line), lines: [tempLine(t), o.line] };
    return {
      ...base,
      html: OUTFIT_Q,
      lines: [OUTFIT_Q],
      preload: [tempLine(t), o.line],
      mount(stage, actions, api) {
        stage.innerHTML = thermometer(t);
        choose(actions, OUTFITS.map((x) => ({ key: x.id, html: `<span class="outfit">${x.pics.map((p) => pic(p)).join('')}</span><small>${x.label}</small>`, label: x.label })), o.id, api, { cls: 'pics', after: said, hint: () => ({ html: esc(tempLine(t)), lines: [tempLine(t)] }) });
      },
      reveal(_s, actions) { markAnswer(actions, o.id); return said; },
    };
  },
});

export function voiceGroups() {
  return [
    { name: 'Vädret', lines: [WEATHER_Q, ...WEATHER.map((w) => w.is)] },
    { name: 'Klä Anna', lines: [...WEATHER.filter((w) => DRESS[w.id]).map(dressQ), DRESSED, MISSING, NOT_THIS, ...CLOTHES.map(clothLine)] },
    { name: 'Termometern', lines: [TEMP_Q, TEMP_HINT, ...TEMPS.map(tempLine)] },
    { name: 'Klä efter termometern', lines: [OUTFIT_Q, ...OUTFITS.map((o) => o.line)] },
  ];
}
void cap;
