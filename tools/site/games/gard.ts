// Storgården: count the animals (tap each one to count it aloud), find where there are most or fewest, who says
// what, and which grown-up animal a young one belongs to. Up to five, then ten, and last up to twenty in rows of five.
import { count } from './common';
import { pic } from './icons';
import { choose, esc, markAnswer, pick, shellGame, shuffle, some, sfx, speak, type Level, type Round } from './shell';

export const LEVELS: Level[] = [
  { id: 1, name: 'Räkna till fem' },
  { id: 2, name: 'Räkna till tio' },
  { id: 3, name: 'Flest och färst' },
  { id: 4, name: 'Vem säger?' },
  { id: 5, name: 'Djurungar' },
  { id: 6, name: 'Räkna till tjugo' },
];
export const ANIMALS = [
  { id: 'ko', one: 'ko', many: 'kor', the: 'Kon', says: 'mu', young: 'kalv', youngThe: 'kalvens', youngIs: 'Kalven' },
  { id: 'gris', one: 'gris', many: 'grisar', the: 'Grisen', says: 'nöff', young: 'kulting', youngThe: 'kultingens', youngIs: 'Kultingen' },
  { id: 'far', one: 'får', many: 'får', the: 'Fåret', says: 'bä', young: 'lamm', youngThe: 'lammets', youngIs: 'Lammet' },
  { id: 'hast', one: 'häst', many: 'hästar', the: 'Hästen', says: 'gnägg', young: 'fol', youngThe: 'fölets', youngIs: 'Fölet' },
  { id: 'get', one: 'get', many: 'getter', the: 'Geten', says: 'mä', young: 'killing', youngThe: 'killingens', youngIs: 'Killingen' },
  { id: 'katt', one: 'katt', many: 'katter', the: 'Katten', says: 'mjau', young: 'kattunge', youngThe: 'kattungens', youngIs: 'Kattungen' },
  { id: 'hona', one: 'höna', many: 'hönor', the: 'Hönan', says: 'kluck', young: 'kyckling', youngThe: 'kycklingens', youngIs: 'Kycklingen' },
  { id: 'anka', one: 'anka', many: 'ankor', the: 'Ankan', says: 'kvack', young: 'ankunge', youngThe: 'ankungens', youngIs: 'Ankungen' },
];
type Animal = (typeof ANIMALS)[number];
export const howMany = (a: Animal) => `Hur många ${a.many} ser du?`;
export const COUNT_HINT = 'Räkna en gång till. Tryck på varje djur.';
export const MOST = 'Var finns det flest djur?';
export const FEWEST = 'Var finns det färst djur?';
export const MOST_HERE = 'Här finns det flest.';
export const FEWEST_HERE = 'Här finns det färst.';
export const whoSays = (a: Animal) => `Vem säger ${a.says}?`;
export const saysLine = (a: Animal) => `${a.the} säger ${a.says}.`;
export const whoseMother = (a: Animal) => `Vem är ${a.youngThe} mamma?`;
export const youngLine = (a: Animal) => `${a.youngIs} är ${a.the.toLowerCase()}s unge.`;

const CSS = `
.g-gard .gstage { width: min(72dvh, 54vw); }
.field { width: 100%; background: rgba(176, 224, 150, .85); border: 3px solid #2B2D5C; border-radius: 26px; padding: 12px; display: flex; flex-wrap: wrap; justify-content: center; align-content: center; gap: 4px; min-height: 180px; }
.field.rows { display: grid; grid-template-columns: repeat(5, 1fr); justify-items: center; }
.beast { border: 0; background: none; padding: 0; position: relative; cursor: pointer; line-height: 0; }
.beast svg { width: clamp(58px, 8vw, 104px); }
.field.rows .beast svg { width: clamp(44px, 5.4vw, 72px); }
.beast i { position: absolute; top: -2px; right: -2px; background: #D9577A; color: #FFFFFF; font: 600 1rem/1.7 Fredoka, sans-serif; font-style: normal; min-width: 1.7em; border-radius: 999px; border: 2px solid #FFFFFF; }
.pens { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 100%; }
.pens .gchoice { background: rgba(176, 224, 150, .9); display: flex; flex-wrap: wrap; justify-content: center; align-content: center; min-height: 180px; }
.pens .gchoice svg { width: clamp(40px, 5vw, 64px); }
.pens .gchoice.yes { background: #3FA56F; }
.sound { font-weight: 600; font-size: clamp(2.2rem, 3vw + 1rem, 3.6rem); background: #FFFFFF; border: 3px solid #2B2D5C; border-radius: 30px; padding: 6px 28px; box-shadow: 0 6px 14px rgba(0,0,0,.2); }
.baby svg { width: clamp(100px, 15vw, 170px); }
`;

export const gardGame = shellGame({
  id: 'gard',
  title: 'Storgården',
  place: 'storgarden',
  levels: LEVELS,
  css: CSS,
  round(level): Round {
    const base = { who: 'olof', place: 'storgarden', where: 'Storgården' };
    if (level === 1 || level === 2 || level === 6) {
      const a = pick(ANIMALS);
      const n = level === 1 ? 1 + Math.floor(Math.random() * 5) : level === 2 ? 4 + Math.floor(Math.random() * 7) : 11 + Math.floor(Math.random() * 10);
      const opts = some([n - 2, n - 1, n + 1, n + 2].filter((x) => x > 0 && x <= 20), 2).concat(n).sort((x, y) => x - y);
      const marks: number[] = [];
      const field = () => `<div class="field${level === 6 ? ' rows' : ''}">${Array.from({ length: n }, (_, i) => `<button class="beast" data-i="${i}" aria-label="${a.one}">${pic(a.id)}${marks.includes(i) ? `<i>${marks.indexOf(i) + 1}</i>` : ''}</button>`).join('')}</div>`;
      return {
        ...base,
        html: `Hur många <b>${esc(a.many)}</b> ser du?`,
        lines: [howMany(a)],
        preload: Array.from({ length: n + 1 }, (_, i) => count(i)),
        mount(stage, actions, api) {
          stage.innerHTML = field();
          stage.addEventListener('click', (e) => {
            const b = (e.target as Element).closest<HTMLButtonElement>('.beast');
            if (!b || api.done()) return;
            const i = +b.dataset.i!;
            if (marks.includes(i)) marks.splice(marks.indexOf(i), 1); else { marks.push(i); sfx.pop(); speak([count(marks.length)]); }
            stage.innerHTML = field();
          }, { signal: api.signal });
          choose(actions, opts.map((x) => ({ key: String(x), html: String(x) })), String(n), api, { cls: 'big', after: { html: `<b>${n}</b>`, lines: [count(n)] }, hint: () => ({ html: COUNT_HINT, lines: [COUNT_HINT] }) });
        },
        reveal(stage, actions) {
          marks.length = 0; for (let i = 0; i < n; i++) marks.push(i);
          stage.innerHTML = field();
          markAnswer(actions, String(n));
          return { html: `<b>${n}</b>`, lines: Array.from({ length: n }, (_, i) => count(i + 1)) };
        },
      };
    }
    if (level === 3) {
      const most = Math.random() < 0.5;
      const [a, b] = some(ANIMALS, 2);
      let x = 0, y = 0;
      while (x === y) { x = 2 + Math.floor(Math.random() * 7); y = 2 + Math.floor(Math.random() * 7); }
      const answer = (most ? x > y : x < y) ? 'a' : 'b';
      const pen = (an: Animal, k: number) => Array.from({ length: k }, () => pic(an.id)).join('');
      const q = most ? MOST : FEWEST, here = most ? MOST_HERE : FEWEST_HERE;
      return {
        ...base,
        html: `Var finns det <b>${most ? 'flest' : 'färst'}</b> djur?`,
        lines: [q],
        mount(stage, _actions, api) {
          choose(stage, [{ key: 'a', html: pen(a, x), label: `${x} ${a.many}` }, { key: 'b', html: pen(b, y), label: `${y} ${b.many}` }], answer, api, { cls: 'pens', after: { html: here, lines: [here] } });
        },
        reveal(stage) { markAnswer(stage, answer); return { html: here, lines: [here] }; },
      };
    }
    if (level === 4) {
      const a = pick(ANIMALS);
      const opts = some(ANIMALS, 3, [a]);
      return {
        ...base,
        html: `Vem säger <b>${esc(a.says)}</b>?`,
        lines: [whoSays(a)],
        mount(stage, actions, api) {
          stage.innerHTML = `<div class="sound">”${esc(a.says)}”</div>`;
          choose(actions, opts.map((o) => ({ key: o.id, html: `${pic(o.id)}<small>${esc(o.one)}</small>`, label: o.one })), a.id, api, { cls: 'pics', after: { html: esc(saysLine(a)), lines: [saysLine(a)] } });
        },
        reveal(_s, actions) { markAnswer(actions, a.id); return { html: esc(saysLine(a)), lines: [saysLine(a)] }; },
      };
    }
    const a = pick(ANIMALS);
    const opts = shuffle(some(ANIMALS, 3, [a]));
    return {
      ...base,
      html: `Vem är ${esc(a.youngThe)} mamma?`,
      lines: [whoseMother(a)],
      mount(stage, actions, api) {
        stage.innerHTML = `<div class="baby">${pic(a.young, a.young)}</div>`;
        choose(actions, opts.map((o) => ({ key: o.id, html: `${pic(o.id)}<small>${esc(o.one)}</small>`, label: o.one })), a.id, api, { cls: 'pics', after: { html: esc(youngLine(a)), lines: [youngLine(a)] } });
      },
      reveal(_s, actions) { markAnswer(actions, a.id); return { html: esc(youngLine(a)), lines: [youngLine(a)] }; },
    };
  },
});

export function voiceGroups() {
  return [
    { name: 'Räkna djuren', lines: [...ANIMALS.map(howMany), COUNT_HINT] },
    { name: 'Flest och färst', lines: [MOST, FEWEST, MOST_HERE, FEWEST_HERE] },
    { name: 'Vem säger?', lines: [...ANIMALS.map(whoSays), ...ANIMALS.map(saysLine)] },
    { name: 'Djurungar', lines: [...ANIMALS.map(whoseMother), ...ANIMALS.map(youngLine)] },
  ];
}
