// Klockan: the clock game in Klocktornet. Someone in the world is going somewhere at a time; the child sets the
// clock (or reads it). Whole hours, then half past, then quarter past and quarter to, then all of them mixed.
import * as K from './clock-logic';
import { character, esc, hush, load, save, sfx, speak, wakeAudio, type Game, type GameCtx } from './kit';

interface Saved { level: number; progress: number; stars: number; n: number }

const R = 110; // the face's radius in the clock's own units

/** The clock face: numerals, minute ticks, and (from the quarters on) the halves for "över" and "i". */
function face(level: number): string {
  let o = '';
  if (level >= 3) {
    o += `<path d="M0 0 V${-R} A${R} ${R} 0 0 1 0 ${R}Z" fill="#E3F3FC"/><path d="M0 0 V${R} A${R} ${R} 0 0 1 0 ${-R}Z" fill="#FDECF1"/>` +
      `<text x="56" y="62" class="half">över</text><text x="-56" y="62" class="half">i</text>`;
  }
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30, q = i % 15 === 0, five = i % 5 === 0;
    const r1 = q ? R - 16 : five ? R - 12 : R - 7;
    o += `<path d="M${(Math.sin(a) * r1).toFixed(1)} ${(-Math.cos(a) * r1).toFixed(1)} L${(Math.sin(a) * (R - 3)).toFixed(1)} ${(-Math.cos(a) * (R - 3)).toFixed(1)}" stroke="#2B2D5C" stroke-width="${q ? 4 : five ? 2.6 : 1.4}" stroke-linecap="round"/>`;
  }
  for (let h = 1; h <= 12; h++) {
    const a = (h * Math.PI) / 6;
    o += `<text x="${(Math.sin(a) * 80).toFixed(1)}" y="${(-Math.cos(a) * 80 + 8).toFixed(1)}" class="num">${h}</text>`;
  }
  return o;
}

export const clockGame: Game = {
  id: 'klockan',
  title: 'Klockan',
  place: 'klocktornet',
  start(ctx: GameCtx) {
    const st: Saved = load('klockan', { level: 1, progress: 0, stars: 0, n: 0 });
    let task: K.Task, T = 0, tries = 0, done = false, lastT = -1;
    const host = ctx.host;
    // every listener on the shared host goes when the game stops, so a second game doesn't hear the first one's clicks
    const off = new AbortController(), signal = off.signal;
    host.innerHTML = `
      <img class="gbg" alt="">
      <div class="gveil"></div>
      <div class="gbar">
        <button class="round" data-act="close" aria-label="Tillbaka"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <div class="gtitle"><span>Klockan</span></div>
        <button class="glevel" data-act="levels" aria-haspopup="true"></button>
        <div class="gstars" aria-label="Stjärnor"><svg viewBox="0 0 24 24"><path d="M12 2.5l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8 6.2 20l1.4-6.4L2.7 9.2l6.5-.7Z" fill="#F2C14E" stroke="#B8862A" stroke-width="1.5" stroke-linejoin="round"/></svg><b></b></div>
      </div>
      <div class="glevels" hidden>${K.LEVELS.map((l) => `<button data-level="${l.id}">${l.name}</button>`).join('')}</div>
      <div class="gmain">
        <div class="gwho">
          <div class="bubble"><p class="say"></p><button class="round small" data-act="again" aria-label="Läs igen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9Z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.5 8.5 0 0 1 0 12"/></svg></button></div>
          <div class="figure"></div>
          <div class="place"><span></span></div>
        </div>
        <div class="gplay">
          <svg class="clock" viewBox="-120 -120 240 240" role="img" aria-label="Klockan">
            <circle r="${R + 6}" fill="#F2C14E" stroke="#2B2D5C" stroke-width="5"/>
            <circle r="${R}" fill="#FFFFFF" stroke="#2B2D5C" stroke-width="3"/>
            <g class="face"></g>
            <g class="hand hour"><path d="M0 12 V-56" stroke="#D9577A" stroke-width="11" stroke-linecap="round"/><circle cy="-56" r="8" fill="#D9577A"/><path class="hit" d="M0 0 V-62" stroke="transparent" stroke-width="34"/></g>
            <g class="hand minute"><path d="M0 16 V-90" stroke="#2F5A9E" stroke-width="6.5" stroke-linecap="round"/><circle cy="-90" r="6.5" fill="#2F5A9E"/><path class="hit" d="M0 0 V-96" stroke="transparent" stroke-width="30"/></g>
            <circle r="8" fill="#2B2D5C"/>
          </svg>
          <div class="gactions"></div>
        </div>
      </div>
      <div class="gprogress" aria-hidden="true"></div>`;
    const $ = <E extends Element = HTMLElement>(s: string) => host.querySelector(s) as unknown as E;
    const clock = $<SVGSVGElement>('.clock');
    const hourHand = $<SVGGElement>('.hand.hour'), minHand = $<SVGGElement>('.hand.minute');

    const draw = (anim = false) => {
      clock.classList.toggle('anim', anim);
      hourHand.style.transform = `rotate(${K.hourAngle(T)}deg)`;
      minHand.style.transform = `rotate(${K.minuteAngle(T)}deg)`;
      clock.setAttribute('aria-label', K.sayTime(T));
    };
    const showStars = () => {
      $('.gstars b').textContent = String(st.stars);
      $('.glevel').textContent = K.LEVELS[st.level - 1].name;
      $('.gprogress').innerHTML = Array.from({ length: K.TO_NEXT_LEVEL }, (_, i) => `<i class="${i < st.progress ? 'on' : ''}"></i>`).join('');
      host.querySelectorAll<HTMLButtonElement>('.glevels button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.level! === st.level)));
    };
    const who = (expr: Parameters<typeof character>[1], pose = 'idle') => { $('.figure').innerHTML = character(task.activity.who, expr, pose); };
    /** The bubble: the time words stand out, and the whole thing is read aloud. */
    const say = (html: string, text: string) => { $('.say').innerHTML = html; speak(text); $('.say').dataset.text = text; };
    const timeHtml = (t: number) => `<b>${esc(K.timeWords(t))}</b>`;

    function next() {
      done = false; tries = 0;
      task = K.makeTask(st.level, st.n, Math.random, lastT);
      lastT = task.T;
      const night = task.hour24 >= 17 || task.hour24 < 6;
      $<HTMLImageElement>('.gbg').src = ctx.still(task.activity.place);
      host.classList.toggle('night', night);
      $('.place span').textContent = (night ? 'Kväll · ' : '') + task.activity.where;
      who('glad');
      host.querySelector('.face')!.innerHTML = face(st.level);
      const act = $('.gactions');
      if (task.mode === 'set') {
        // start somewhere else: at level 1 only the hour is wrong, so the long hand stays on twelve
        do { T = st.level === 1 ? Math.floor(Math.random() * 12) * 60 : Math.floor(Math.random() * 48) * 15; } while (T === task.T);
        clock.classList.add('settable');
        act.innerHTML = `<button class="gbtn go" data-act="check">Klar!</button>`;
        say(`${esc(task.activity.text)} ${timeHtml(task.T)}.<br><small>Kan du ställa klockan?</small>`, `${task.activity.text} ${K.timeWords(task.T)}. Kan du ställa klockan?`);
      } else {
        T = task.T;
        clock.classList.remove('settable');
        act.innerHTML = task.options!.map((o) => `<button class="gbtn opt" data-t="${o}">${esc(cap(K.timeWords(o)))}</button>`).join('');
        say(`${esc(task.activity.text)}.<br><small>Vad är klockan?</small>`, `${task.activity.text}. Vad är klockan?`);
      }
      draw();
    }
    const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

    function right() {
      done = true;
      const first = tries === 0;
      st.stars += 1; st.n += 1; st.progress += 1;
      let up = false;
      if (st.progress >= K.TO_NEXT_LEVEL && st.level < K.LEVELS.length) { st.level += 1; st.progress = 0; up = true; }
      if (st.progress >= K.TO_NEXT_LEVEL) st.progress = 0;
      save('klockan', st);
      who('skrattar', 'armsUp');
      clock.classList.add('happy');
      setTimeout(() => clock.classList.remove('happy'), 900);
      const m = task.T % 60;
      if (m === 0) sfx.bell(Math.floor(task.T / 60) || 12); else sfx.ding();
      const praise = first ? ['Rätt!', 'Precis!', 'Jättebra!', 'Snyggt!'][st.n % 4] : 'Nu blev det rätt!';
      const lead = up ? `Du kan ${K.LEVELS[st.level - 2].name.toLowerCase()}! Nu provar vi ${K.LEVELS[st.level - 1].name.toLowerCase()}.` : '';
      say(`${praise} ${esc(K.sayTime(task.T))}${lead ? `<br><small>${esc(lead)}</small>` : ''}`, `${praise} ${K.sayTime(task.T)} ${lead}`);
      if (up) setTimeout(() => sfx.hooray(), m === 0 ? 600 * (Math.floor(task.T / 60) || 12) : 500);
      $('.gactions').innerHTML = `<button class="gbtn next" data-act="next">Nästa <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>`;
      showStars();
      flyStar();
    }
    function wrong(got: number) {
      tries += 1;
      sfx.hmm();
      who('fundersam');
      if (tries >= 3) {
        // show how it looks, then go on without a star
        done = true;
        T = task.T; draw(true);
        say(`Så här ser det ut: ${timeHtml(task.T)}.`, `Så här ser det ut när klockan är ${K.timeWords(task.T).replace(/^klockan /, '')}.`);
        $('.gactions').innerHTML = `<button class="gbtn next" data-act="next">Nästa <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>`;
        st.n += 1; save('klockan', st);
        return;
      }
      const h = K.hint(task.T, got);
      say(`Nästan! ${esc(h)}`, `Nästan! ${h}`);
    }
    function flyStar() {
      const s = document.createElement('div');
      s.className = 'flystar';
      s.innerHTML = $('.gstars svg').outerHTML;
      const from = clock.getBoundingClientRect(), to = $('.gstars').getBoundingClientRect();
      s.style.left = `${from.left + from.width / 2 - 24}px`; s.style.top = `${from.top + from.height / 2 - 24}px`;
      host.append(s);
      requestAnimationFrame(() => { s.style.transform = `translate(${to.left - from.left - from.width / 2 + 24}px, ${to.top - from.top - from.height / 2 + 4}px) scale(.5)`; s.style.opacity = '0.4'; });
      setTimeout(() => s.remove(), 900);
    }

    // ---- turning the hands
    let dragging: 'hour' | 'minute' | null = null;
    const pointAngle = (e: PointerEvent) => {
      const r = clock.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      return { a: K.angleOf(dx, dy), d: (Math.hypot(dx, dy) / (r.width / 2)) * 120 };
    };
    const move = (e: PointerEvent) => {
      const { a } = pointAngle(e);
      const before = T;
      T = dragging === 'hour' ? K.dragHour(T, a) : K.dragMinute(T, a, 5);
      if (T !== before) { sfx.tick(); draw(); }
    };
    clock.addEventListener('pointerdown', (e) => {
      wakeAudio();
      if (task.mode !== 'set' || done) return;
      const onHand = (e.target as Element).closest('.hand');
      const { d } = pointAngle(e);
      dragging = onHand ? (onHand.classList.contains('hour') ? 'hour' : 'minute') : d < 66 ? 'hour' : 'minute';
      clock.setPointerCapture(e.pointerId);
      clock.classList.add('dragging', dragging);
      move(e);
      e.preventDefault();
    });
    clock.addEventListener('pointermove', (e) => { if (dragging) move(e); });
    const end = () => { if (!dragging) return; clock.classList.remove('dragging', 'hour', 'minute'); dragging = null; };
    clock.addEventListener('pointerup', end); clock.addEventListener('pointercancel', end);

    // ---- buttons
    host.addEventListener('click', (e) => {
      const b = (e.target as Element).closest('button');
      if (!b) { $('.glevels').hidden = true; return; }
      wakeAudio();
      const act = b.dataset.act;
      if (act === 'close') return ctx.close();
      if (act === 'again') return speak($('.say').dataset.text ?? '');
      if (act === 'levels') { $('.glevels').hidden = !$('.glevels').hidden; return; }
      if (b.dataset.level) { st.level = +b.dataset.level; st.progress = 0; save('klockan', st); $('.glevels').hidden = true; showStars(); next(); return; }
      if (act === 'next') return next();
      if (act === 'check' && !done) return T === task.T ? right() : wrong(T);
      if (b.dataset.t && !done) {
        const t = +b.dataset.t;
        if (t === task.T) { b.classList.add('yes'); right(); } else { b.classList.add('no'); b.disabled = true; wrong(t); }
      }
    }, { signal });
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') ctx.close();
      if (task.mode !== 'set' || done) return;
      if (e.key === 'ArrowRight') { T = K.norm(T + 15); draw(); }
      if (e.key === 'ArrowLeft') { T = K.norm(T - 15); draw(); }
      if (e.key === 'ArrowUp') { T = K.norm(T + 60); draw(); }
      if (e.key === 'ArrowDown') { T = K.norm(T - 60); draw(); }
    };
    document.addEventListener('keydown', keys, { signal });

    showStars();
    next();
    return () => { hush(); off.abort(); host.innerHTML = ''; host.classList.remove('night'); };
  },
};
