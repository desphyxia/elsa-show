// Musikrummet: Elsa plays a short tune on the coloured keys and the child plays it back; each time it goes well the
// tune grows by a note. Three keys, then five; then a drum: Elsa beats a rhythm of quick and slow beats and the
// child beats the same (the tempo may differ, the pattern must not).
import { esc, sfx, shellGame, type Level, type Round } from './shell';

export const LEVELS: Level[] = [
  { id: 1, name: 'Tre tangenter' },
  { id: 2, name: 'Fem tangenter' },
  { id: 3, name: 'Slå takten' },
];
export const LISTEN = 'Lyssna noga.';
export const PLAY_SAME = 'Spela samma toner som Elsa.';
export const YOUR_TURN = 'Nu är det din tur.';
export const AGAIN = 'Lyssna igen.';
export const LONGER = 'Melodin blir en ton längre.';
export const LOVELY = 'Vad fint det lät!';
export const DRUM = 'Lyssna på trumman och slå samma takt.';
export const DRUM_TURN = 'Nu slår du på trumman.';
export const DRUM_HINT = 'Lyssna igen. Vissa slag är snabba och vissa är långsamma.';

const KEYS = [
  { f: 261.6, c: '#E5484D', name: 'röd' }, { f: 293.7, c: '#F28C28', name: 'orange' }, { f: 329.6, c: '#F2C14E', name: 'gul' },
  { f: 392.0, c: '#3FA56F', name: 'grön' }, { f: 440.0, c: '#3B82C4', name: 'blå' },
];
/** A tune of `len` notes on `keys` keys, never the same key three times in a row. */
export function tune(len: number, keys: number, rng: () => number = Math.random): number[] {
  const t: number[] = [];
  while (t.length < len) { const k = Math.floor(rng() * keys); if (t.length >= 2 && t[t.length - 1] === k && t[t.length - 2] === k) continue; t.push(k); }
  return t;
}
/** A rhythm: the gaps between `beats` beats, each a whole (1) or half (0.5) beat, never more than two halves in a row. */
export function rhythm(beats: number, rng: () => number = Math.random): number[] {
  const g: number[] = [];
  while (g.length < beats - 1) { const half = rng() < 0.45 && !(g.at(-1) === 0.5 && g.at(-2) === 0.5); g.push(half ? 0.5 : 1); }
  if (!g.includes(0.5) && g.length) g[Math.floor(rng() * g.length)] = 0.5;
  return g;
}
/** Whether tapped gaps (seconds) follow the pattern, at any steady tempo. */
export function sameRhythm(tapped: number[], pattern: number[]): boolean {
  if (tapped.length !== pattern.length) return false;
  const beat = tapped.reduce((a, b) => a + b, 0) / pattern.reduce((a, b) => a + b, 0);
  if (beat < 0.18 || beat > 1.6) return false;
  return tapped.every((d, i) => Math.abs(d / beat - pattern[i]) < 0.25); // nearer the right length than the other
}

const CSS = `
.g-musik .gstage { width: min(76dvh, 56vw); }
.keys { display: flex; gap: 8px; width: 100%; height: clamp(150px, 34dvh, 280px); }
.keys button { flex: 1; border: 3px solid #2B2D5C; border-radius: 10px 10px 22px 22px; cursor: pointer; box-shadow: 0 8px 0 rgba(43,45,92,.55); transition: transform .08s, filter .08s; touch-action: manipulation; }
.keys button.lit { transform: translateY(6px); box-shadow: 0 2px 0 rgba(43,45,92,.55); filter: brightness(1.35) saturate(1.2); }
.keys.wait button { cursor: default; }
.dots { display: flex; gap: 8px; min-height: 26px; justify-content: center; }
.dots i { width: 22px; height: 22px; border-radius: 50%; border: 3px solid #2B2D5C; background: rgba(255,255,255,.85); }
.dots i.on { background: #F2C14E; }
.drum { width: clamp(170px, 30dvh, 260px); aspect-ratio: 1; border-radius: 50%; border: 5px solid #2B2D5C; background: radial-gradient(circle, #FFF8EA 0 60%, #F3E2C2 61%); box-shadow: 0 0 0 14px #D9577A, 0 0 0 17px #2B2D5C, 0 14px 22px 14px rgba(0,0,0,.25); cursor: pointer; touch-action: manipulation; margin: 20px; }
.drum.hit { transform: scale(.95); background: radial-gradient(circle, #FFFFFF 0 60%, #F2C14E 61%); }
.beats { display: flex; align-items: center; gap: 0; height: 40px; }
.beats i { width: 26px; height: 26px; border-radius: 50%; background: #2B2D5C; flex: none; }
.beats i.on { background: #F2C14E; box-shadow: 0 0 0 3px #2B2D5C; }
.beats b { display: block; height: 4px; background: rgba(43,45,92,.3); flex: none; }
`;

export const musikGame = shellGame({
  id: 'musik',
  title: 'Musikrummet',
  place: 'musikrummet',
  levels: LEVELS,
  css: CSS,
  round(level, _n, _ctx, progress): Round {
    const base = { who: 'elsa', place: 'musikrummet', where: 'Musikrummet' };
    const timers: number[] = [];
    const later = (ms: number, f: () => void) => { timers.push(window.setTimeout(f, ms)); };
    if (level < 3) {
      const keys = level === 1 ? 3 : 5;
      const t = tune((level === 1 ? 2 : 3) + progress, keys);
      let at = 0, playing = false;
      return {
        ...base,
        html: `${progress ? `${LONGER} ` : ''}${LISTEN}<br><small>${PLAY_SAME}</small>`,
        lines: [...(progress ? [LONGER] : []), LISTEN, PLAY_SAME],
        preload: [YOUR_TURN, AGAIN, LOVELY],
        tries: 3,
        mount(stage, _actions, api) {
          stage.innerHTML = `<div class="keys wait">${KEYS.slice(0, keys).map((k, i) => `<button data-k="${i}" style="background:${k.c}" aria-label="${k.name}"></button>`).join('')}</div><div class="dots">${t.map(() => '<i></i>').join('')}</div>`;
          const keyEls = [...stage.querySelectorAll<HTMLButtonElement>('.keys button')];
          const light = (k: number, ms = 380) => { keyEls[k].classList.add('lit'); later(ms, () => keyEls[k].classList.remove('lit')); };
          const dots = () => stage.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i < at));
          const play = (wait: number) => {
            playing = true; at = 0; dots();
            stage.querySelector('.keys')!.classList.add('wait');
            t.forEach((k, i) => later(wait + i * 650, () => { sfx.note(KEYS[k].f, 0.55); light(k); }));
            later(wait + t.length * 650 + 200, () => { playing = false; stage.querySelector('.keys')!.classList.remove('wait'); if (!api.done()) { api.say(YOUR_TURN, [YOUR_TURN]); } });
          };
          play(3200 + (progress ? 1500 : 0));
          stage.addEventListener('pointerdown', (e) => {
            const b = (e.target as Element).closest<HTMLButtonElement>('.keys button');
            if (!b || playing || api.done()) return;
            const k = +b.dataset.k!;
            sfx.note(KEYS[k].f, 0.5); light(k, 250);
            if (k === t[at]) {
              at++; dots();
              if (at === t.length) later(500, () => api.right({ html: LOVELY, lines: [LOVELY] }));
            } else {
              api.wrong({ html: AGAIN, lines: [AGAIN] });
              if (!api.done()) play(1800);
            }
          }, { signal: api.signal });
          api.signal.addEventListener('abort', () => timers.forEach(clearTimeout));
        },
        reveal(stage) {
          const keyEls = [...stage.querySelectorAll<HTMLButtonElement>('.keys button')];
          t.forEach((k, i) => setTimeout(() => { sfx.note(KEYS[k].f, 0.7); keyEls[k]?.classList.add('lit'); setTimeout(() => keyEls[k]?.classList.remove('lit'), 600); }, 1800 + i * 900));
          return { html: `${AGAIN}`, lines: [AGAIN] };
        },
      };
    }
    const gaps = rhythm(3 + Math.min(progress, 3));
    const times = gaps.reduce((a, g) => [...a, a[a.length - 1] + g], [0]);
    const BEAT = 0.55;
    let taps: number[] = [], playing = false;
    return {
      ...base,
      html: `${esc(DRUM)}`,
      lines: [DRUM],
      preload: [DRUM_TURN, DRUM_HINT, LOVELY],
      mount(stage, _actions, api) {
        const total = times[times.length - 1];
        stage.innerHTML = `<div class="beats">${times.map((x, i) => `${i ? `<b style="width:${((x - times[i - 1]) / Math.max(1, total)) * 200}px"></b>` : ''}<i></i>`).join('')}</div><button class="drum" aria-label="Trumman"></button>`;
        const drum = stage.querySelector('.drum')!, dots = [...stage.querySelectorAll('.beats i')];
        const hit = (i?: number) => { drum.classList.add('hit'); later(120, () => drum.classList.remove('hit')); if (i != null) { dots[i]?.classList.add('on'); } };
        const play = (wait: number) => {
          playing = true; taps = []; dots.forEach((d) => d.classList.remove('on'));
          times.forEach((x, i) => later(wait + x * BEAT * 1000, () => { sfx.drum(); hit(i); }));
          later(wait + total * BEAT * 1000 + 700, () => { playing = false; dots.forEach((d) => d.classList.remove('on')); if (!api.done()) api.say(DRUM_TURN, [DRUM_TURN]); });
        };
        play(3000);
        let quiet = 0;
        const judge = () => {
          const got = taps.slice(1).map((x, i) => x - taps[i]);
          if (sameRhythm(got, gaps)) later(400, () => api.right({ html: LOVELY, lines: [LOVELY] }));
          else { api.wrong({ html: DRUM_HINT, lines: [DRUM_HINT] }); if (!api.done()) play(3600); }
        };
        drum.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          if (playing || api.done()) return;
          sfx.drum(); hit(taps.length);
          taps.push(performance.now() / 1000);
          clearTimeout(quiet);
          if (taps.length === times.length) judge();
          else quiet = window.setTimeout(() => { if (taps.length) judge(); }, 2600);
        }, { signal: api.signal });
        api.signal.addEventListener('abort', () => { timers.forEach(clearTimeout); clearTimeout(quiet); });
      },
      reveal(stage) {
        const dots = [...stage.querySelectorAll('.beats i')];
        times.forEach((x, i) => setTimeout(() => { sfx.drum(); dots[i]?.classList.add('on'); }, 2000 + x * BEAT * 1000));
        return { html: AGAIN, lines: [AGAIN] };
      },
    };
  },
});

export function voiceGroups() {
  return [{ name: 'Musikrummet', lines: [LISTEN, PLAY_SAME, YOUR_TURN, AGAIN, LONGER, LOVELY, DRUM, DRUM_TURN, DRUM_HINT] }];
}

