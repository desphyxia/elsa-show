// Bageriet: the queen has baked buns. First the child puts a number of buns on a plate, counting aloud; then shares
// buns out one at a time ("en till dig och en till dig") so that everyone at the table gets the same.
import { amount, count } from './common';
import { pic } from './icons';
import { character } from './kit';
import { esc, sfx, shellGame, speak, type Level, type Round } from './shell';

export const LEVELS: Level[] = [
  { id: 1, name: 'Räkna till fem' },
  { id: 2, name: 'Räkna till tio' },
  { id: 3, name: 'Dela på två' },
  { id: 4, name: 'Dela på tre' },
  { id: 5, name: 'Dela på fyra' },
];
const FRIENDS = ['elsa', 'anna', 'olof', 'kristoffer'];
const NAMES: Record<string, string> = { elsa: 'Elsa', anna: 'Anna', olof: 'Olof', kristoffer: 'Kristoffer' };
const buns = (n: number) => `${amount(n)} ${n === 1 ? 'bulle' : 'bullar'}`;
export const putLine = (n: number) => `Lägg ${buns(n)} på fatet.`;
export const thereLine = (n: number) => `Det finns ${buns(n)}.`;
export const shareLine = (k: number) => `Dela dem lika mellan ${FRIENDS.slice(0, k).map((f) => NAMES[f]).join(', ').replace(/, ([^,]*)$/, ' och $1')}.`;
export const eachLine = (n: number) => `Alla fick ${buns(n)} var.`;
export const showPut = (n: number) => `Så här ser ${buns(n)} ut.`;
export const SHOW_SHARE = 'Så här blir det lika.';
export const TOO_FEW = 'Det är för få bullar på fatet.';
export const TOO_MANY = 'Det är för många bullar på fatet.';
export const LEFT = 'Det finns bullar kvar på plåten.';
export const UNEQUAL = 'Någon har fått fler än de andra.';
export const HOW_SHARE = 'Tryck på ett fat för att lägga en bulle där.';

export function task(level: number, rng: () => number = Math.random): { put?: number; total?: number; plates?: number } {
  const r = (a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
  if (level === 1) return { put: r(1, 5) };
  if (level === 2) return { put: r(4, 10) };
  const plates = level - 1;
  return { plates, total: plates * r(1, plates === 4 ? 3 : 4) };
}

const CSS = `
.g-bageri .gstage { width: min(70dvh, 52vw); }
.bake { width: 100%; display: grid; gap: 12px; justify-items: center; }
.tray { width: 100%; min-height: 96px; background: #4A4458; border: 3px solid #2B2D5C; border-radius: 12px; display: flex; flex-wrap: wrap; justify-content: center; align-content: center; gap: 2px; padding: 8px; box-shadow: inset 0 0 0 6px #5E5870; }
.bun { border: 0; background: none; padding: 0; line-height: 0; cursor: pointer; }
.bun svg { width: clamp(44px, 5.6vw, 66px); filter: drop-shadow(0 3px 3px rgba(0,0,0,.3)); }
.plates { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; width: 100%; }
.plate { border: 0; background: none; padding: 0; cursor: pointer; display: grid; justify-items: center; gap: 2px; font: inherit; color: #2B2D5C; flex: 1 1 0; min-width: 0; max-width: 280px; }
.plate .who svg { height: clamp(70px, 10vh, 110px); width: auto; }
.plate .dish { width: 100%; min-height: 84px; background: radial-gradient(ellipse at center, #FFFFFF 0 55%, #E3F3FC 56% 70%, #FFFFFF 71%); border: 3px solid #2B2D5C; border-radius: 50%; display: flex; flex-wrap: wrap; justify-content: center; align-content: center; gap: 0; padding: 10px 16px; }
.plate .dish .bun svg { width: clamp(34px, 4.4vw, 50px); }
.plate b { font-weight: 600; font-size: 1.05rem; }
.plate.big { max-width: 380px; }
.plate.big .dish { min-height: 130px; }
.plate.big .dish .bun svg { width: clamp(44px, 5.6vw, 66px); }
.bake .n { background: #2B2D5C; color: #FFFFFF; border-radius: 999px; padding: 2px 14px; font-weight: 600; font-size: 1.2rem; }
@media (max-height: 520px) { .tray { min-height: 60px; } .bun svg { width: 38px; } .plate .who svg { height: 54px; } .plate .dish { min-height: 56px; } .plate.big .dish { min-height: 80px; } .plate.big .dish .bun svg, .plate .dish .bun svg { width: 32px; } }
`;

export const bageriGame = shellGame({
  id: 'bageri',
  title: 'Bageriet',
  place: 'bageriet',
  levels: LEVELS,
  css: CSS,
  round(level): Round {
    const t = task(level);
    const bun = (where: string, i: number) => `<button class="bun" data-where="${where}" data-i="${i}" aria-label="Bulle">${pic('bulle')}</button>`;
    if (t.put) {
      const want = t.put, max = level === 1 ? 6 : 12;
      let plate = 0;
      return {
        who: 'mamma', place: 'bageriet', where: 'Bageriet',
        html: `Lägg <b>${want}</b> ${want === 1 ? 'bulle' : 'bullar'} på fatet.`,
        lines: [putLine(want)],
        preload: [TOO_FEW, TOO_MANY, ...Array.from({ length: 13 }, (_, i) => count(i))],
        mount(stage, actions, api) {
          const draw = () => {
            stage.innerHTML = `<div class="bake"><div class="tray">${Array.from({ length: max - plate }, (_, i) => bun('tray', i)).join('')}</div>` +
              `<div class="plates"><div class="plate big"><div class="dish">${Array.from({ length: plate }, (_, i) => bun('plate', i)).join('')}</div></div></div>` +
              `${plate ? `<span class="n">${plate}</span>` : ''}</div>`;
          };
          draw();
          stage.addEventListener('click', (e) => {
            const b = (e.target as Element).closest<HTMLButtonElement>('.bun');
            if (!b || api.done()) return;
            if (b.dataset.where === 'tray') { plate++; sfx.pop(); speak([count(plate)]); } else { plate--; sfx.pop(); }
            draw();
          }, { signal: api.signal });
          actions.innerHTML = '<button class="gbtn go" data-done>Klar!</button>';
          actions.addEventListener('click', (e) => {
            if (!(e.target as Element).closest('[data-done]') || api.done()) return;
            if (plate === want) api.right({ html: `<b>${want}</b>`, lines: [count(want)] });
            else api.wrong(plate < want ? { html: TOO_FEW, lines: [TOO_FEW] } : { html: TOO_MANY, lines: [TOO_MANY] });
          }, { signal: api.signal });
        },
        reveal(stage, actions) {
          plate = want;
          stage.querySelector('.dish')!.innerHTML = Array.from({ length: want }, () => `<span class="bun">${pic('bulle')}</span>`).join('');
          actions.innerHTML = '';
          return { html: esc(showPut(want)), lines: [showPut(want)] };
        },
      };
    }
    const k = t.plates!, total = t.total!, each = total / k;
    const who = FRIENDS.slice(0, k);
    let onPlate = who.map(() => 0);
    const left = () => total - onPlate.reduce((a, b) => a + b, 0);
    return {
      who: 'mamma', place: 'bageriet', where: 'Bageriet',
      html: `Det finns <b>${total}</b> bullar. Dela dem lika mellan ${who.map((f) => NAMES[f]).join(', ').replace(/, ([^,]*)$/, ' och $1')}.<br><small>${HOW_SHARE}</small>`,
      lines: [thereLine(total), shareLine(k), HOW_SHARE],
      preload: [LEFT, UNEQUAL, eachLine(each)],
      tries: 3,
      mount(stage, actions, api) {
        const draw = () => {
          stage.innerHTML = `<div class="bake"><div class="tray">${Array.from({ length: left() }, (_, i) => `<span class="bun">${pic('bulle')}</span>`).join('') || '&nbsp;'}</div>` +
            `<div class="plates">${who.map((f, p) => `<button class="plate" data-p="${p}" aria-label="${NAMES[f]}s fat"><span class="who">${character(f, 'glad')}</span><div class="dish">${Array.from({ length: onPlate[p] }, (_, i) => `<span class="bun" data-back="${p}">${pic('bulle')}</span>`).join('')}</div><b>${NAMES[f]}</b></button>`).join('')}</div></div>`;
        };
        draw();
        stage.addEventListener('click', (e) => {
          if (api.done()) return;
          const back = (e.target as Element).closest<HTMLElement>('[data-back]');
          if (back) { onPlate[+back.dataset.back!]--; sfx.pop(); draw(); return; }
          const pl = (e.target as Element).closest<HTMLButtonElement>('.plate');
          if (!pl || left() === 0) return;
          onPlate[+pl.dataset.p!]++; sfx.pop(); draw();
        }, { signal: api.signal });
        actions.innerHTML = '<button class="gbtn go" data-done>Klar!</button>';
        actions.addEventListener('click', (e) => {
          if (!(e.target as Element).closest('[data-done]') || api.done()) return;
          if (left() > 0) return api.wrong({ html: LEFT, lines: [LEFT] });
          if (onPlate.some((n) => n !== each)) return api.wrong({ html: UNEQUAL, lines: [UNEQUAL] });
          api.right({ html: `Alla fick <b>${each}</b> var.`, lines: [eachLine(each)] });
        }, { signal: api.signal });
      },
      reveal(stage, actions) {
        onPlate = who.map(() => each);
        stage.querySelector('.tray')!.innerHTML = '&nbsp;';
        stage.querySelectorAll('.plate .dish').forEach((d) => { d.innerHTML = Array.from({ length: each }, () => `<span class="bun">${pic('bulle')}</span>`).join(''); });
        actions.innerHTML = '';
        return { html: `${SHOW_SHARE} Alla får <b>${each}</b> var.`, lines: [SHOW_SHARE, eachLine(each)] };
      },
    };
  },
});

export function voiceGroups() {
  const totals = [...new Set([2, 3, 4].flatMap((k) => Array.from({ length: k === 4 ? 3 : 4 }, (_, i) => k * (i + 1))))].sort((a, b) => a - b);
  return [
    { name: 'Lägg på fatet', lines: [...Array.from({ length: 10 }, (_, i) => putLine(i + 1)), TOO_FEW, TOO_MANY] },
    { name: 'Så här många', lines: Array.from({ length: 10 }, (_, i) => showPut(i + 1)) },
    { name: 'Dela lika', lines: [...totals.map(thereLine), shareLine(2), shareLine(3), shareLine(4), HOW_SHARE, LEFT, UNEQUAL, SHOW_SHARE, ...[1, 2, 3, 4].map(eachLine)] },
  ];
}
