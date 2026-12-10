// Skolan: Olof has dropped snowflakes with letters on them. Find a letter, find the letter a word starts with, read a
// short word and pick its picture, and last spell the family's names and short words, letter by letter.
import { pic } from './icons';
import { character } from './kit';
import { cap, choose, esc, markAnswer, pick, shellGame, shuffle, some, sfx, type Level, type Round } from './shell';

export const LEVELS: Level[] = [
  { id: 1, name: 'Hitta bokstaven' },
  { id: 2, name: 'Första ljudet' },
  { id: 3, name: 'Läs ordet' },
  { id: 4, name: 'Stava' },
];
export const LETTERS = 'ABDEFGHIJKLMNOPRSTUVÅÄÖ'.split('');
const ALL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ'.split('');
const CHARS: Record<string, string> = { Elsa: 'elsa', Anna: 'anna', Olof: 'olof', Sven: 'sven' };
export const WORDS: { w: string; pic: string }[] = [
  ['sol', 'sol'], ['måne', 'mane'], ['fisk', 'fisk'], ['båt', 'bat'], ['hus', 'hus'], ['gran', 'gran'], ['bulle', 'bulle'], ['äpple', 'appel'],
  ['glass', 'glass'], ['katt', 'katt'], ['ko', 'ko'], ['gris', 'gris'], ['anka', 'anka'], ['nyckel', 'nyckel'], ['hjärta', 'hjarta'],
  ['tulpan', 'tulpan'], ['svamp', 'svamp'], ['pumpa', 'pumpa'], ['löv', 'lov'], ['jordgubbe', 'jordgubbe'],
  ['Elsa', 'elsa'], ['Anna', 'anna'], ['Olof', 'olof'], ['Sven', 'sven'],
].map(([w, p]) => ({ w, pic: p }));
export const READ = ['sol', 'ko', 'båt', 'hus', 'fisk', 'gris', 'katt', 'måne', 'anka', 'gran', 'glass', 'bulle', 'äpple', 'Elsa', 'Anna', 'Olof', 'Sven'];
export const SPELL = ['Elsa', 'Anna', 'Olof', 'Sven', 'sol', 'ko', 'båt', 'hus', 'fisk', 'katt', 'gris', 'anka'];

export const findLine = (l: string) => `Hitta bokstaven ${l}.`;
export const startsQ = (w: string) => `Vilken bokstav börjar ${w} på?`;
export const startsLine = (w: string) => `${cap(w)} börjar på ${w[0].toUpperCase()}.`;
export const READ_Q = 'Vilken bild passar ordet?';
export const wordLine = (w: string) => `${cap(w)}.`;
export const spellLine = (w: string) => `Stava ${w}.`;
export const NEXT_HINT = 'Lyssna på ordet och titta på nästa bokstav.';
export const LETTER_HINT = 'Titta noga på bokstäverna.';

const pictureOf = (w: string) => { const x = WORDS.find((o) => o.w === w)!; return CHARS[w] ? character(CHARS[w]) : pic(x.pic); };
const flake = (l: string) => `<span class="fl">${l}</span>`;

const CSS = `
.g-skola .gstage { width: min(64dvh, 48vw); }
.g-skola .gchoices.flakes .gchoice { border-radius: 50%; width: clamp(84px, 11vw, 128px); height: clamp(84px, 11vw, 128px); padding: 0; background: radial-gradient(circle, #FFFFFF 0 52%, #E3F3FC 53%); font-size: clamp(2.2rem, 3vw + 1rem, 3.6rem); align-content: center; }
.g-skola .gchoices.flakes .gchoice.yes { background: #3FA56F; }
.word { font-weight: 600; font-size: clamp(3rem, 5vw + 1rem, 5.4rem); letter-spacing: .12em; background: #FFFFFF; border: 3px solid #2B2D5C; border-radius: 26px; padding: 4px 30px; box-shadow: 0 6px 14px rgba(0,0,0,.2); }
.thing svg { width: clamp(130px, 19vw, 220px); height: auto; filter: drop-shadow(0 8px 10px rgba(0,0,0,.18)); }
.slots { display: flex; gap: 8px; justify-content: center; }
.slots span { width: clamp(52px, 7vw, 80px); height: clamp(62px, 8.5vw, 96px); border-bottom: 5px solid #2B2D5C; font-weight: 600; font-size: clamp(2.2rem, 3vw + 1rem, 3.6rem); display: grid; place-items: center; background: rgba(255,255,255,.7); border-radius: 12px 12px 0 0; }
.slots span.on { background: #FFFFFF; }
.letters { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
.letters button { border: 3px solid #2B2D5C; border-radius: 50%; width: clamp(66px, 8.5vw, 100px); height: clamp(66px, 8.5vw, 100px); background: radial-gradient(circle, #FFFFFF 0 52%, #E3F3FC 53%); color: #2B2D5C; font: inherit; font-weight: 600; font-size: clamp(1.8rem, 2.4vw + 1rem, 3rem); cursor: pointer; box-shadow: 0 6px 14px rgba(0,0,0,.2); }
.letters button:disabled { visibility: hidden; }
.letters button.peek { background: #F2C14E; }
`;

export const skolaGame = shellGame({
  id: 'skola',
  title: 'Skolan',
  place: 'skolan',
  levels: LEVELS,
  css: CSS,
  round(level): Round {
    const base = { who: 'elsa', place: 'skolan', where: 'Skolan' };
    if (level === 1) {
      const l = pick(LETTERS);
      const opts = some(LETTERS, level === 1 ? 3 : 4, [l]);
      return {
        ...base,
        html: `Hitta bokstaven <b>${l}</b>.`,
        lines: [findLine(l)],
        mount(stage, actions, api) {
          stage.innerHTML = `<div class="thing">${pic('snoflinga')}</div>`;
          choose(actions, opts.map((o) => ({ key: o, html: flake(o) })), l, api, { cls: 'flakes', hint: () => ({ html: LETTER_HINT, lines: [LETTER_HINT, findLine(l)] }) });
        },
        reveal(_s, actions) { markAnswer(actions, l); return { html: `Det här är <b>${l}</b>.`, lines: [findLine(l)] }; },
      };
    }
    if (level === 2) {
      const w = pick(WORDS).w, first = w[0].toUpperCase();
      const opts = some(LETTERS.filter((x) => x !== first), 2).concat(first).sort();
      return {
        ...base,
        html: `Vilken bokstav börjar <b>${esc(w)}</b> på?`,
        lines: [startsQ(w)],
        mount(stage, actions, api) {
          stage.innerHTML = `<div class="thing">${pictureOf(w)}</div>`;
          choose(actions, opts.map((o) => ({ key: o, html: flake(o) })), first, api, { cls: 'flakes', after: { html: esc(startsLine(w)), lines: [startsLine(w)] }, hint: () => ({ html: `Lyssna: ${esc(w)}.`, lines: [startsQ(w)] }) });
        },
        reveal(_s, actions) { markAnswer(actions, first); return { html: esc(startsLine(w)), lines: [startsLine(w)] }; },
      };
    }
    if (level === 3) {
      const w = pick(READ);
      const opts = some(READ, 3, [w]);
      return {
        ...base,
        html: READ_Q,
        lines: [READ_Q],
        mount(stage, actions, api) {
          stage.innerHTML = `<div class="word">${esc(w.toUpperCase())}</div>`;
          choose(actions, opts.map((o) => ({ key: o, html: pictureOf(o), label: o })), w, api, { cls: 'pics', after: { html: `Det står <b>${esc(w.toUpperCase())}</b>.`, lines: [wordLine(w)] } });
        },
        reveal(_s, actions) { markAnswer(actions, w); return { html: `Det står <b>${esc(w.toUpperCase())}</b>.`, lines: [wordLine(w)] }; },
      };
    }
    const w = pick(SPELL), W = w.toUpperCase().split('');
    const extra = some(ALL.filter((x) => !W.includes(x)), 2);
    const tiles = shuffle([...W, ...extra]);
    let at = 0;
    return {
      ...base,
      html: `Stava <b>${esc(w)}</b>.`,
      lines: [spellLine(w)],
      tries: 4,
      mount(stage, actions, api) {
        stage.innerHTML = `<div class="thing">${pictureOf(w)}</div><div class="slots">${W.map(() => '<span></span>').join('')}</div>`;
        actions.innerHTML = `<div class="letters">${tiles.map((l, i) => `<button data-i="${i}">${l}</button>`).join('')}</div>`;
        actions.addEventListener('click', (e) => {
          const b = (e.target as Element).closest<HTMLButtonElement>('.letters button');
          if (!b || api.done()) return;
          actions.querySelectorAll('.peek').forEach((x) => x.classList.remove('peek'));
          if (b.textContent === W[at]) {
            const slot = stage.querySelectorAll('.slots span')[at];
            slot.textContent = W[at]; slot.classList.add('on');
            b.disabled = true; sfx.pop(); at++;
            if (at === W.length) api.right({ html: `<b>${esc(w.toUpperCase())}</b>`, lines: [wordLine(w)] });
          } else {
            const right = [...actions.querySelectorAll<HTMLButtonElement>('.letters button')].find((x) => !x.disabled && x.textContent === W[at]);
            right?.classList.add('peek');
            api.wrong({ html: NEXT_HINT, lines: [NEXT_HINT, wordLine(w)] });
          }
        }, { signal: api.signal });
      },
      reveal(stage, actions) {
        stage.querySelectorAll('.slots span').forEach((s, i) => { s.textContent = W[i]; s.classList.add('on'); });
        actions.innerHTML = '';
        return { html: `Så stavas <b>${esc(w.toUpperCase())}</b>.`, lines: [wordLine(w)] };
      },
    };
  },
});

export function voiceGroups() {
  return [
    { name: 'Hitta bokstaven', lines: [...LETTERS.map(findLine), LETTER_HINT] },
    { name: 'Första ljudet', lines: [...WORDS.map((x) => startsQ(x.w)), ...WORDS.map((x) => startsLine(x.w))] },
    { name: 'Läs och stava', lines: [READ_Q, NEXT_HINT, ...SPELL.map(spellLine), ...[...new Set([...READ, ...SPELL])].map(wordLine)] },
  ];
}
