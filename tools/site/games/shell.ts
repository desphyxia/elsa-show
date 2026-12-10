// The frame every game after Klockan shares: the place behind, the bar (back, title, level, stars), the one who asks
// with a speech bubble read aloud, the play area, the "Nästa" button, the five dots towards the next level, and the
// rules: no punishment for a wrong answer, a hint after each, the answer shown after three tries, five right in a
// row of rounds steps up a level and two shown answers in a row step down one. A game gives its levels and makes
// rounds; each round draws its own play area and calls right() or wrong().
import * as C from './common';
import { character, esc, hush, load, preload, save, sfx, speak, wakeAudio, type Game, type GameCtx } from './kit';
import type { Expression } from '../../../src/rig/types';

export interface Level {
  id: number;
  name: string;
  /** Levels with a part are grouped (Stjärntornet: Planeterna, Stjärnbilderna, Formerna); levelling up stays in it. */
  part?: string;
}
export interface Said {
  html: string;
  lines: string[];
}
export interface RoundApi {
  right(after?: Said): void;
  wrong(hint?: Said): void;
  say(html: string, lines: string[]): void;
  who(expr: Expression, pose?: string): void;
  done(): boolean;
  /** Ends the round without a star (the game showed the answer itself). */
  give(after?: Said): void;
  signal: AbortSignal;
  ctx: GameCtx;
}
export interface Round {
  who: string;
  /** The background id behind the game. */
  place: string;
  where?: string;
  night?: boolean;
  html: string;
  lines: string[];
  preload?: string[];
  /** Draw the play area (stage) and the buttons under it (actions), and wire them to api.right/api.wrong. */
  mount(stage: HTMLElement, actions: HTMLElement, api: RoundApi): void;
  /** After three wrong tries: show the answer in the play area and say it. */
  reveal?(stage: HTMLElement, actions: HTMLElement): Said;
  tries?: number;
}
export interface ShellGame {
  id: string;
  title: string;
  place: string;
  levels: Level[];
  /** A round at this level; n counts rounds played, for variety; progress is the right answers so far at this level (0–4). */
  round(level: number, n: number, ctx: GameCtx, progress: number): Round;
  css?: string;
}
interface Saved { level: number; progress: number; stars: number; n: number; shown: number; parts: Record<string, number> }

const TO_NEXT = 5;
const NEXT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';

export function shellGame(def: ShellGame): Game {
  return {
    id: def.id,
    title: def.title,
    place: def.place,
    start(ctx: GameCtx) {
      const st: Saved = load(def.id, { level: def.levels[0].id, progress: 0, stars: 0, n: 0, shown: 0, parts: {} });
      if (!def.levels.some((l) => l.id === st.level)) st.level = def.levels[0].id;
      const host = ctx.host;
      const off = new AbortController(), signal = off.signal;
      const parts = [...new Set(def.levels.map((l) => l.part).filter(Boolean))] as string[];
      const lv = (id = st.level) => def.levels.find((l) => l.id === id)!;
      const inPart = (l: Level) => def.levels.filter((x) => x.part === l.part);
      host.innerHTML = `
        <style>${def.css ?? ''}</style>
        <img class="gbg" alt="">
        <div class="gveil"></div>
        <div class="gbar">
          <button class="round" data-act="close" aria-label="Tillbaka"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          <div class="gtitle"><span>${esc(def.title)}</span></div>
          <button class="glevel" data-act="levels" aria-haspopup="true"></button>
          <div class="gstars" aria-label="Stjärnor"><svg viewBox="0 0 24 24"><path d="M12 2.5l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8 6.2 20l1.4-6.4L2.7 9.2l6.5-.7Z" fill="#F2C14E" stroke="#B8862A" stroke-width="1.5" stroke-linejoin="round"/></svg><b></b></div>
        </div>
        ${parts.length ? `<div class="gparts">${parts.map((p) => `<button data-part="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}
        <div class="glevels" hidden>${(parts.length ? parts : [undefined]).map((p) => `${p ? `<p>${esc(p)}</p>` : ''}${def.levels.filter((l) => l.part === p).map((l) => `<button data-level="${l.id}">${esc(l.name)}</button>`).join('')}`).join('')}</div>
        <div class="gmain">
          <div class="gwho">
            <div class="bubble"><p class="say"></p><button class="round small" data-act="again" aria-label="Läs igen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9Z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.5 8.5 0 0 1 0 12"/></svg></button></div>
            <div class="figure"></div>
            <div class="place"><span></span></div>
          </div>
          <div class="gplay"><div class="gstage"></div><div class="gactions"></div></div>
        </div>
        <div class="gprogress" aria-hidden="true"></div>`;
      host.classList.add(`g-${def.id}`);
      host.classList.toggle('parted', parts.length > 0);
      const $ = <E extends Element = HTMLElement>(s: string) => host.querySelector(s) as unknown as E;
      let round: Round, tries = 0, finished = false, spoken: string[] = [];
      let roundOff: AbortController | null = null;

      const say = (html: string, lines: string[]) => { $('.say').innerHTML = html; spoken = lines; speak(lines); };
      const who = (expr: Expression, pose = 'idle') => { $('.figure').innerHTML = character(round.who, expr, pose); };
      const showStars = () => {
        $('.gstars b').textContent = String(st.stars);
        $('.glevel').textContent = lv().name;
        $('.gprogress').innerHTML = Array.from({ length: TO_NEXT }, (_, i) => `<i class="${i < st.progress ? 'on' : ''}"></i>`).join('');
        host.querySelectorAll<HTMLButtonElement>('.glevels button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.level! === st.level)));
        host.querySelectorAll<HTMLButtonElement>('.gparts button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.part === lv().part)));
      };
      const nextButton = () => { $('.gactions').innerHTML = `<button class="gbtn next" data-act="next">Nästa ${NEXT_SVG}</button>`; };
      const setLevel = (id: number) => {
        st.level = id; st.progress = 0; st.shown = 0;
        const p = lv().part; if (p) st.parts[p] = id;
        save(def.id, st);
      };

      const api: RoundApi = {
        signal,
        ctx,
        done: () => finished,
        say,
        who,
        right(after) {
          if (finished) return;
          finished = true;
          const first = tries === 0;
          st.stars += 1; st.n += 1; st.progress += 1; st.shown = 0;
          const part = inPart(lv()), at = part.indexOf(lv());
          let up = false;
          if (st.progress >= TO_NEXT) {
            st.progress = 0;
            if (at < part.length - 1) { setLevel(part[at + 1].id); up = true; }
          }
          save(def.id, st);
          who('skrattar', 'armsUp');
          sfx.ding();
          if (up) setTimeout(() => sfx.hooray(), 500);
          const praise = first ? C.PRAISE[st.n % C.PRAISE.length] : C.PRAISE_LATE;
          say(`${praise}${after ? ` ${after.html}` : ''}${up ? `<br><small>${C.LEVEL_UP}</small>` : ''}`, [praise, ...(after?.lines ?? []), ...(up ? [C.LEVEL_UP] : [])]);
          nextButton();
          showStars();
          flyStar();
        },
        wrong(hint) {
          if (finished) return;
          tries += 1;
          sfx.hmm();
          who('fundersam');
          if (tries >= (round.tries ?? 3)) return showAnswer();
          say(`${C.ALMOST}${hint ? ` ${hint.html}` : ` ${C.TRY_AGAIN}`}`, [C.ALMOST, ...(hint ? hint.lines : [C.TRY_AGAIN])]);
        },
        give(after) {
          if (finished) return;
          finished = true;
          st.n += 1; save(def.id, st);
          if (after) say(after.html, after.lines);
          nextButton();
        },
      };
      function showAnswer() {
        finished = true;
        roundOff?.abort();
        const shown = round.reveal ? round.reveal($('.gstage'), $('.gactions')) : { html: C.SHOW, lines: [C.SHOW] };
        st.n += 1; st.shown += 1;
        let down = false;
        const part = inPart(lv()), at = part.indexOf(lv());
        if (st.shown >= 2 && at > 0) { setLevel(part[at - 1].id); down = true; }
        save(def.id, st);
        say(`${shown.html}${down ? `<br><small>${C.LEVEL_DOWN}</small>` : ''}`, [...shown.lines, ...(down ? [C.LEVEL_DOWN] : [])]);
        nextButton();
        showStars();
      }
      function flyStar() {
        const s = document.createElement('div');
        s.className = 'flystar';
        s.innerHTML = $('.gstars svg').outerHTML;
        const from = $('.gstage').getBoundingClientRect(), to = $('.gstars').getBoundingClientRect();
        s.style.left = `${from.left + from.width / 2 - 24}px`; s.style.top = `${from.top + from.height / 2 - 24}px`;
        host.append(s);
        requestAnimationFrame(() => { s.style.transform = `translate(${to.left - from.left - from.width / 2 + 24}px, ${to.top - from.top - from.height / 2 + 4}px) scale(.5)`; s.style.opacity = '0.4'; });
        setTimeout(() => s.remove(), 900);
      }
      function next() {
        roundOff?.abort();
        roundOff = new AbortController();
        finished = false; tries = 0;
        round = def.round(st.level, st.n, ctx, st.progress);
        preload([...C.PRAISE, C.PRAISE_LATE, C.ALMOST, ...(round.preload ?? [])]);
        $<HTMLImageElement>('.gbg').src = ctx.still(round.place);
        host.classList.toggle('night', !!round.night);
        $('.place span').textContent = round.where ?? '';
        $('.place').hidden = !round.where;
        who('glad');
        const stage = $('.gstage'), actions = $('.gactions');
        stage.innerHTML = ''; actions.innerHTML = ''; stage.className = 'gstage';
        // the round's listeners go with the round (and with the game: stopping aborts the round too)
        round.mount(stage, actions, { ...api, signal: roundOff.signal });
        say(round.html, round.lines);
        showStars();
      }

      host.addEventListener('click', (e) => {
        const b = (e.target as Element).closest('button');
        wakeAudio();
        if (!b) { $('.glevels').hidden = true; return; }
        const act = b.dataset.act;
        if (act === 'close') return ctx.close();
        if (act === 'again') return speak(spoken);
        if (act === 'levels') { $('.glevels').hidden = !$('.glevels').hidden; return; }
        if (b.dataset.level) { setLevel(+b.dataset.level); $('.glevels').hidden = true; next(); return; }
        if (b.dataset.part) {
          const p = b.dataset.part;
          setLevel(st.parts[p] ?? def.levels.find((l) => l.part === p)!.id);
          next(); return;
        }
        if (act === 'next') return next();
      }, { signal });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') ctx.close(); }, { signal });

      showStars();
      next();
      return () => { hush(); roundOff?.abort(); off.abort(); host.innerHTML = ''; host.classList.remove('night', 'parted', `g-${def.id}`); };
    },
  };
}

// ---------------------------------------------------------------- helpers for the rounds
export interface Choice {
  key: string;
  /** What the button shows (a picture, a word, or both). */
  html: string;
  label?: string;
}
/**
 * Buttons to pick one from. The right one calls api.right(after); a wrong one is greyed out and gives its hint.
 * `say` reads a choice aloud when it is picked (its word), before the praise or the hint.
 */
export function choose(box: HTMLElement, choices: Choice[], answer: string, api: RoundApi, opts: {
  cls?: string; after?: Said; hint?: (key: string) => Said | undefined;
} = {}): void {
  box.innerHTML = `<div class="gchoices ${opts.cls ?? ''}">${choices.map((c) => `<button class="gchoice" data-key="${esc(c.key)}"${c.label ? ` aria-label="${esc(c.label)}"` : ''}>${c.html}</button>`).join('')}</div>`;
  box.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('.gchoice');
    if (!b || api.done() || b.disabled) return;
    if (b.dataset.key === answer) { b.classList.add('yes'); api.right(opts.after); } else { b.classList.add('no'); b.disabled = true; api.wrong(opts.hint?.(b.dataset.key!)); }
  }, { signal: api.signal });
}
/** Show which choice was right (after three tries). */
export function markAnswer(box: HTMLElement, answer: string): void {
  box.querySelectorAll<HTMLButtonElement>('.gchoice').forEach((b) => { b.disabled = true; if (b.dataset.key === answer) b.classList.add('yes'); });
}
export const shuffle = <T>(xs: T[], rng: () => number = Math.random): T[] => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const pick = <T>(xs: readonly T[], rng: () => number = Math.random): T => xs[Math.floor(rng() * xs.length)];
/** `n` different items from xs, the given ones first. */
export function some<T>(xs: readonly T[], n: number, must: T[] = [], rng: () => number = Math.random): T[] {
  return shuffle([...must, ...shuffle(xs.filter((x) => !must.includes(x)), rng).slice(0, n - must.length)], rng);
}
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export { esc, preload, sfx, speak, hush };
