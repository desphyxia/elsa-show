// Godisbutiken: Anna wants candy and the child pays with coins from the purse, counting aloud as each one goes on the
// counter. One-kronor coins up to five, then up to ten, then five-kronor coins, then ten-kronor coins up to twenty,
// and last the change: what comes back when you pay with a bigger coin.
import { amount, count } from './common';
import { coin, pic } from './icons';
import { choose, esc, markAnswer, pick, shellGame, sfx, some, speak, type Level, type Round } from './shell';

export const LEVELS: Level[] = [
  { id: 1, name: 'Enkronor till fem' },
  { id: 2, name: 'Enkronor till tio' },
  { id: 3, name: 'Femkronor' },
  { id: 4, name: 'Tiokronor' },
  { id: 5, name: 'Växel' },
];
export const CANDY = [
  { id: 'klubba', name: 'en klubba' }, { id: 'kola', name: 'en kola' }, { id: 'polkagris', name: 'en polkagris' },
  { id: 'choklad', name: 'en chokladkaka' }, { id: 'lakrits', name: 'en lakritssnäcka' }, { id: 'gelehjarta', name: 'ett gelehjärta' },
  { id: 'karamell', name: 'en karamell' }, { id: 'marsipangris', name: 'en marsipangris' },
];
const kronor = (n: number) => `${amount(n)} ${n === 1 ? 'krona' : 'kronor'}`;
export const wantLine = (c: (typeof CANDY)[number]) => `Anna vill köpa ${c.name}.`;
export const priceLine = (n: number) => `Det kostar ${kronor(n)}.`;
export const ASK_PAY = 'Lägg rätt pengar på disken.';
export const TOO_FEW = 'Det är för lite. Lägg dit fler mynt.';
export const TOO_MANY = 'Det är för mycket. Ta bort några mynt.';
export const paidLine = (n: number) => `Det blev ${kronor(n)}.`;
export const showLine = (n: number) => `Så här mycket är ${kronor(n)}.`;
export const payWithLine = (c: number) => `Du betalar med en ${c === 5 ? 'femkrona' : 'tiokrona'}.`;
export const ASK_CHANGE = 'Hur mycket får du tillbaka?';
export const backLine = (n: number) => `Du får ${kronor(n)} tillbaka.`;

/** The fewest coins for an amount, biggest first. */
export function coinsFor(n: number, kinds: number[]): number[] {
  const out: number[] = [];
  for (const k of [...kinds].sort((a, b) => b - a)) while (n >= k) { out.push(k); n -= k; }
  return out;
}
/** What a level asks: the price, the coins in the purse, and (for change) the coin paid with. */
export function task(level: number, rng: () => number = Math.random): { price: number; purse: number[]; paid?: number } {
  const r = (a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
  if (level === 1) return { price: r(1, 5), purse: Array(6).fill(1) };
  if (level === 2) return { price: r(4, 10), purse: Array(10).fill(1) };
  if (level === 3) return { price: r(5, 10), purse: [5, 5, 1, 1, 1, 1, 1] };
  if (level === 4) return { price: r(10, 20), purse: [10, 5, 5, 1, 1, 1, 1, 1] };
  const paid = rng() < 0.5 ? 5 : 10;
  return { price: r(1, paid - 1), purse: [], paid };
}

const CSS = `
.g-godis .gstage { width: min(68dvh, 50vw); }
.shop { width: 100%; display: grid; gap: 10px; justify-items: center; }
.shop .ware { display: flex; align-items: center; gap: 14px; }
.shop .ware svg { width: clamp(90px, 13vw, 150px); filter: drop-shadow(0 6px 8px rgba(0,0,0,.2)); }
.shop .tag { background: #FFFFFF; border: 3px solid #2B2D5C; border-radius: 14px 30px 30px 14px; padding: 6px 20px 6px 16px; font-weight: 600; font-size: clamp(1.6rem, 2vw + 1rem, 2.6rem); box-shadow: 0 6px 14px rgba(0,0,0,.18); white-space: nowrap; }
.shop .counter { width: 100%; min-height: 110px; background: #C98B5A; border: 3px solid #2B2D5C; border-radius: 18px; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px; padding: 8px; box-shadow: inset 0 -10px 0 #A86E42; position: relative; }
.shop .counter .sum { position: absolute; right: 10px; top: -18px; background: #2B2D5C; color: #FFFFFF; border-radius: 999px; padding: 2px 14px; font-weight: 600; font-size: 1.3rem; }
.shop .purse { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px; background: rgba(255,255,255,.75); border: 3px dashed #2B2D5C; border-radius: 22px; padding: 8px 10px; min-height: 90px; width: 100%; }
.shop .c { border: 0; background: none; padding: 0; cursor: pointer; line-height: 0; }
.shop .c svg { width: clamp(52px, 7vw, 80px); filter: drop-shadow(0 3px 3px rgba(0,0,0,.25)); }
.shop .c.v10 svg { width: clamp(60px, 8vw, 92px); }
.shop .c.v1 svg { width: clamp(44px, 6vw, 68px); }
.shop .label { font-weight: 600; font-size: .95rem; color: #2B2D5C; }
.shop .paywith { display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 1.3rem; background: rgba(255,255,255,.85); border-radius: 16px; padding: 4px 14px; }
.shop .paywith svg { width: 74px; }
@media (max-height: 520px) { .shop .ware svg { width: 64px; } .shop .tag { font-size: 1.4rem; } .shop .counter { min-height: 64px; } .shop .purse { min-height: 56px; padding: 4px; } .shop .c svg { width: 44px; } .shop .c.v1 svg { width: 38px; } .shop .c.v10 svg { width: 50px; } }
`;

export const godisGame = shellGame({
  id: 'godis',
  title: 'Godisbutiken',
  place: 'godisbutiken',
  levels: LEVELS,
  css: CSS,
  round(level): Round {
    const candy = pick(CANDY);
    const t = task(level);
    const intro = { html: `Anna vill köpa ${esc(candy.name)}. Det kostar <b>${t.price} kr</b>.`, lines: [wantLine(candy), priceLine(t.price)] };
    const ware = `<div class="ware">${pic(candy.id)}<div class="tag">${t.price} kr</div></div>`;
    if (t.paid) {
      const back = t.paid - t.price;
      const opts = some(Array.from({ length: t.paid - 1 }, (_, i) => i + 1), 3, [back]);
      return {
        who: 'anna', place: 'godisbutiken', where: 'Godisbutiken',
        html: `${intro.html}<br><small>Du betalar med ${t.paid} kr. ${ASK_CHANGE}</small>`,
        lines: [...intro.lines, payWithLine(t.paid), ASK_CHANGE],
        preload: [backLine(back)],
        mount(stage, actions, api) {
          stage.innerHTML = `<div class="shop">${ware}<div class="paywith">Du betalar: ${coin(t.paid!)}</div></div>`;
          choose(actions, opts.map((n) => ({ key: String(n), html: `${n} kr` })), String(back), api, { cls: 'big', after: { html: esc(backLine(back)), lines: [backLine(back)] } });
        },
        reveal(_stage, actions) { markAnswer(actions, String(back)); return { html: esc(backLine(back)), lines: [backLine(back)] }; },
      };
    }
    let onCounter: number[] = [];
    let purse = [...t.purse];
    const sum = () => onCounter.reduce((a, b) => a + b, 0);
    return {
      who: 'anna', place: 'godisbutiken', where: 'Godisbutiken',
      html: `${intro.html}<br><small>${ASK_PAY}</small>`,
      lines: [...intro.lines, ASK_PAY],
      preload: [paidLine(t.price), TOO_FEW, TOO_MANY, ...Array.from({ length: 29 }, (_, i) => count(i))],
      mount(stage, actions, api) {
        const draw = () => {
          const coins = (xs: number[], where: string) => xs.map((v, i) => `<button class="c v${v}" data-where="${where}" data-i="${i}">${coin(v)}</button>`).join('');
          stage.innerHTML = `<div class="shop">${ware}<div class="counter">${coins(onCounter, 'counter')}${onCounter.length ? `<span class="sum">${sum()} kr</span>` : '<span class="label">Disken</span>'}</div>` +
            `<div class="purse">${coins(purse, 'purse')}</div><span class="label">Plånboken</span></div>`;
        };
        draw();
        stage.addEventListener('click', (e) => {
          const b = (e.target as Element).closest<HTMLButtonElement>('.c');
          if (!b || api.done()) return;
          const i = +b.dataset.i!;
          if (b.dataset.where === 'purse') { onCounter.push(purse[i]); purse.splice(i, 1); sfx.coin(); speak([count(sum())]); }
          else { purse.push(onCounter[i]); purse.sort((a, z) => z - a); onCounter.splice(i, 1); sfx.pop(); }
          draw();
        }, { signal: api.signal });
        actions.innerHTML = `<button class="gbtn go" data-pay>Betala</button>`;
        actions.addEventListener('click', (e) => {
          if (!(e.target as Element).closest('[data-pay]') || api.done()) return;
          const s = sum();
          if (s === t.price) api.right({ html: esc(paidLine(s)), lines: [paidLine(s)] });
          else api.wrong(s < t.price ? { html: esc(TOO_FEW), lines: [TOO_FEW] } : { html: esc(TOO_MANY), lines: [TOO_MANY] });
        }, { signal: api.signal });
      },
      reveal(stage, actions) {
        const kinds = [...new Set(t.purse)];
        onCounter = coinsFor(t.price, kinds); purse = [];
        stage.querySelector('.counter')!.innerHTML = onCounter.map((v) => `<span class="c v${v}">${coin(v)}</span>`).join('') + `<span class="sum">${t.price} kr</span>`;
        actions.innerHTML = '';
        return { html: esc(showLine(t.price)), lines: [showLine(t.price)] };
      },
    };
  },
});

export function voiceGroups() {
  const prices = Array.from({ length: 20 }, (_, i) => i + 1);
  return [
    { name: 'Godiset', lines: CANDY.map(wantLine) },
    { name: 'Priset', lines: prices.map(priceLine) },
    { name: 'Betala', lines: [ASK_PAY, TOO_FEW, TOO_MANY, ...prices.map(paidLine)] },
    { name: 'Så här mycket', lines: prices.map(showLine) },
    { name: 'Växel', lines: [payWithLine(5), payWithLine(10), ASK_CHANGE, ...Array.from({ length: 9 }, (_, i) => backLine(i + 1))] },
  ];
}
