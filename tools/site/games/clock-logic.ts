// Klockan (the clock game) without the screen: Swedish clock words, the steps from whole hours to quarters, the
// hands' angles, and the tasks. Time is minutes on a 12-hour face, 0..719 (0 = twelve o'clock).

export const HOURS = ['tolv', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva'];
const hourWord = (h: number) => HOURS[((h % 12) + 12) % 12];

/** How a Swedish child says the time: "klockan tre", "kvart över tre", "halv fyra", "kvart i fyra". */
export function timeWords(T: number): string {
  const h = Math.floor(norm(T) / 60), m = norm(T) % 60;
  const next = hourWord(h + 1), cur = hourWord(h);
  switch (m) {
    case 0: return `klockan ${cur}`;
    case 5: return `fem över ${cur}`;
    case 10: return `tio över ${cur}`;
    case 15: return `kvart över ${cur}`;
    case 20: return `tjugo över ${cur}`;
    case 25: return `fem i halv ${next}`;
    case 30: return `halv ${next}`;
    case 35: return `fem över halv ${next}`;
    case 40: return `tjugo i ${next}`;
    case 45: return `kvart i ${next}`;
    case 50: return `tio i ${next}`;
    case 55: return `fem i ${next}`;
    default: return `${h || 12}.${String(m).padStart(2, '0')}`;
  }
}
/** The same, as the answer to "Vad är klockan?": "Klockan är halv fyra." */
/** The time in digits, as on a digital clock: 3:00, 3:30, 12:45. */
export const digital = (T: number) => `${Math.floor(T / 60) % 12 || 12}:${String(T % 60).padStart(2, '0')}`;
export const sayTime = (T: number) => `Klockan är ${timeWords(T).replace(/^klockan /, '')}.`;

export const norm = (T: number) => ((Math.round(T) % 720) + 720) % 720;

// ---------------------------------------------------------------- the hands
/** Angles in degrees clockwise from twelve. The hour hand moves on between the hours, as on a real clock. */
export const minuteAngle = (T: number) => (norm(T) % 60) * 6;
export const hourAngle = (T: number) => (norm(T) / 60) * 30;

/** Dragging the long hand to `angle`: it snaps to `step` minutes and, passing twelve, carries the hour with it. */
export function dragMinute(T: number, angle: number, step = 5): number {
  const m = norm(T) % 60;
  const nm = (Math.round(angle / 6 / step) * step) % 60;
  let d = nm - m;
  if (d > 30) d -= 60;
  if (d < -30) d += 60;
  return norm(T + d);
}
/** Dragging the short hand to `angle`: it picks the hour that puts the hand nearest there, keeping the minutes. */
export function dragHour(T: number, angle: number): number {
  const m = norm(T) % 60;
  const h = Math.round(angle / 30 - m / 60);
  return norm(h * 60 + m);
}
/** Lengths of the hands and half the width of what can be grabbed (in the clock's units, its rim at 120). */
export const HOUR_LEN = 62, MINUTE_LEN = 96, GRAB = 18;
/** Whether a point (angle, distance from the centre) is on a hand pointing at `handAngle`, `len` long. */
const onHand = (angle: number, dist: number, handAngle: number, len: number) => {
  const r = ((angle - handAngle) * Math.PI) / 180;
  const along = dist * Math.cos(r), across = Math.abs(dist * Math.sin(r));
  return along >= -12 && along <= len + 10 && across <= GRAB;
};
/**
 * Which hand a press at (angle, distance) takes. Where the two lie on top of each other, the short one is taken
 * along its length and the long one beyond its tip; away from the hands, the inner part of the face turns the
 * short hand and the outer part the long one.
 */
export function pickHand(T: number, angle: number, dist: number): 'hour' | 'minute' {
  const h = onHand(angle, dist, hourAngle(T), HOUR_LEN), m = onHand(angle, dist, minuteAngle(T), MINUTE_LEN);
  if (h && m) return dist <= HOUR_LEN + 10 ? 'hour' : 'minute';
  if (h) return 'hour';
  if (m) return 'minute';
  return dist < 66 ? 'hour' : 'minute';
}
/** Pointer position (relative to the centre, y down) to a clock angle. */
export const angleOf = (dx: number, dy: number) => ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;

// ---------------------------------------------------------------- levels
export interface Level { id: number; name: string; minutes: [number, number][] }
/** Minutes past the hour each step asks for, with weights. */
export const LEVELS: Level[] = [
  { id: 1, name: 'Hela timmar', minutes: [[0, 1]] },
  { id: 2, name: 'Halvtimmar', minutes: [[30, 3], [0, 1]] },
  { id: 3, name: 'Kvartar', minutes: [[15, 3], [45, 3], [30, 1], [0, 1]] },
  { id: 4, name: 'Blandat', minutes: [[0, 1], [15, 1], [30, 1], [45, 1]] },
];
/** Correct answers that move a child on to the next level. */
export const TO_NEXT_LEVEL = 5;

// ---------------------------------------------------------------- tasks
export type Who = 'elsa' | 'anna' | 'kristoffer' | 'sven' | 'olof' | 'mamma' | 'pappa' | 'snowhare';
export const WHO_NAME: Record<Who, string> = {
  elsa: 'Elsa', anna: 'Anna', kristoffer: 'Kristoffer', sven: 'Sven', olof: 'Olof',
  mamma: 'Drottningen', pappa: 'Kungen', snowhare: 'Snöharen',
};
/** Something that happens somewhere in the world, at a time of day (24-hour clock, earliest and latest hour). */
export interface Activity { who: Who; text: string; /** The scene behind the game. */ place: string; /** Its name. */ where: string; from: number; to: number }
export const ACTIVITIES: Activity[] = [
  { who: 'elsa', text: 'Elsa ska äta frukost i Matsalen', place: 'matsalen', where: 'Matsalen', from: 7, to: 8 },
  { who: 'pappa', text: 'Kungen ska öppna Porten', place: 'porten', where: 'Porten', from: 8, to: 9 },
  { who: 'kristoffer', text: 'Kristoffer ska åka till Issjön och såga is', place: 'issjon', where: 'Issjön', from: 7, to: 9 },
  { who: 'sven', text: 'Sven ska få morötter i Stallet', place: 'stallet', where: 'Stallet', from: 8, to: 11 },
  { who: 'anna', text: 'Anna ska köpa bullar i Bageriet', place: 'bageriet', where: 'Bageriet', from: 9, to: 11 },
  { who: 'olof', text: 'Olof ska bygga en snögubbe på Snökullen', place: 'snowy-hill', where: 'Snökullen', from: 10, to: 12 },
  { who: 'anna', text: 'Anna ska åka skridskor på Stortorget', place: 'stortorget', where: 'Stortorget', from: 13, to: 15 },
  { who: 'kristoffer', text: 'Kristoffer ska lämna is i Hamnen', place: 'hamnen', where: 'Hamnen', from: 10, to: 14 },
  { who: 'snowhare', text: 'Snöharen ska hälsa på sina ungar på Harängen', place: 'harangen', where: 'Harängen', from: 12, to: 15 },
  { who: 'elsa', text: 'Elsa ska spela piano i Musikrummet', place: 'musikrummet', where: 'Musikrummet', from: 14, to: 16 },
  { who: 'anna', text: 'Anna ska åka kälke i Kälkbacken', place: 'kalkbacken', where: 'Kälkbacken', from: 13, to: 15 },
  { who: 'mamma', text: 'Drottningen bjuder på middag i Matsalen', place: 'matsalen-night', where: 'Matsalen', from: 17, to: 18 },
  { who: 'olof', text: 'Olof ska titta på stjärnorna i Stjärntornet', place: 'stjarntornet-night', where: 'Stjärntornet', from: 19, to: 20 },
  { who: 'elsa', text: 'Elsa och Anna ska läsa saga i Sagorummet', place: 'sagorummet-night', where: 'Sagorummet', from: 19, to: 19 },
  { who: 'anna', text: 'Det är läggdags i Systrarnas rum', place: 'systrarnas-rum-night', where: 'Systrarnas rum', from: 20, to: 20 },
];

export type Mode = 'set' | 'read';
export interface Task {
  mode: Mode;
  /** The right time on the 12-hour face (minutes). */
  T: number;
  activity: Activity;
  /** The day or evening the task happens in (24-hour clock), for the picture behind the game. */
  hour24: number;
  /** In a reading task: three times to choose between, the right one among them. */
  options?: number[];
}

type Rng = () => number;
const pickWeighted = <T,>(rng: Rng, items: [T, number][]): T => {
  let r = rng() * items.reduce((a, [, w]) => a + w, 0);
  for (const [v, w] of items) if ((r -= w) < 0) return v;
  return items[items.length - 1][0];
};

/** A new task at a level, not the same time as the last one. Every third task asks to read the clock instead. */
export function makeTask(level: number, n: number, rng: Rng = Math.random, lastT = -1): Task {
  const lv = LEVELS[Math.min(Math.max(level, 1), LEVELS.length) - 1];
  for (let tries = 0; ; tries++) {
    const m = pickWeighted(rng, lv.minutes);
    // half past and quarter to are said with the next hour: "halv åtta" is 7.30, so the activity's hours shift
    const acts = ACTIVITIES;
    const activity = acts[Math.floor(rng() * acts.length)];
    const hour24 = activity.from + Math.floor(rng() * (activity.to - activity.from + 1));
    const T = norm((hour24 % 12) * 60 + m);
    if (T === lastT && tries < 20) continue;
    const mode: Mode = n % 3 === 2 ? 'read' : 'set';
    const task: Task = { mode, T, activity, hour24 };
    if (mode === 'read') task.options = readOptions(T, lv, rng);
    return task;
  }
}
/** Three answers: the right one and two that are easy to mix up with it (the hour next to it, or half past / quarter). */
export function readOptions(T: number, lv: Level, rng: Rng = Math.random): number[] {
  const h = Math.floor(T / 60), m = T % 60;
  const near = [
    norm((h + 1) * 60 + m), norm((h - 1) * 60 + m),
    ...lv.minutes.map(([mm]) => mm).filter((mm) => mm !== m).map((mm) => norm(h * 60 + mm)),
    norm(h * 60 + ((m + 30) % 60)),
  ].filter((x, i, a) => x !== T && a.indexOf(x) === i);
  const wrong: number[] = [];
  while (wrong.length < 2 && near.length) wrong.push(near.splice(Math.floor(rng() * near.length), 1)[0]);
  const all = [T, ...wrong];
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all;
}

/** A gentle hint after a wrong try, about the hand that is wrong. */
export function hint(target: number, got: number): string {
  const tm = norm(target) % 60, gm = norm(got) % 60;
  if (tm !== gm) {
    return ({
      0: 'Den långa visaren ska peka rakt upp, på tolv.',
      15: 'Kvart över: den långa visaren pekar på tre.',
      30: 'Halv: den långa visaren pekar rakt ner, på sex.',
      45: 'Kvart i: den långa visaren pekar på nio.',
    } as Record<number, string>)[tm] ?? 'Titta på den långa visaren igen.';
  }
  const next = hourWord(Math.floor(norm(target) / 60) + 1);
  if (tm === 30) return `Halv ${next} är en halvtimme innan ${next}. Den korta visaren står mitt emellan.`;
  if (tm === 45) return `Kvart i ${next} är strax innan ${next}. Den korta visaren är nästan framme vid ${next}.`;
  return 'Den korta visaren visar timmen. Vrid den till rätt siffra.';
}

// ---------------------------------------------------------------- what is said aloud
// Every sentence the game says is recorded with the narrator's voice (tools/site-voice.ts); the game plays the
// recordings in order. These builders are the only place the spoken sentences are made, so the list below and
// the game always agree.
export const ASK_SET = 'Kan du ställa klockan?';
export const ASK_READ = 'Vad är klockan?';
export const PRAISE = ['Rätt!', 'Precis!', 'Jättebra!', 'Snyggt!'];
export const PRAISE_LATE = 'Nu blev det rätt!';
export const ALMOST = 'Nästan!';
export const setLine = (a: Activity, T: number) => `${a.text} ${timeWords(T)}.`;
export const readLine = (a: Activity) => `${a.text}.`;
export const revealLine = (T: number) => `Så här ser det ut när klockan är ${timeWords(T).replace(/^klockan /, '')}.`;
export const levelUpLine = (from: number) => `Du kan ${LEVELS[from - 1].name.toLowerCase()}! Nu provar vi ${LEVELS[from].name.toLowerCase()}.`;

/** Every time the game can ask for: each activity at each of its hours, at every quarter. */
function allTasks(): { a: Activity; T: number }[] {
  const minutes = [...new Set(LEVELS.flatMap((l) => l.minutes.map(([m]) => m)))];
  const out: { a: Activity; T: number }[] = [];
  for (const a of ACTIVITIES) for (let h = a.from; h <= a.to; h++) for (const m of minutes) out.push({ a, T: norm((h % 12) * 60 + m) });
  return out;
}
/** Everything the clock game can say, in groups as the game uses them (for recording and for the voice review). */
export function voiceGroups(): { name: string; lines: string[] }[] {
  const tasks = allTasks();
  const times = [...new Set(tasks.map(({ T }) => T))].sort((a, b) => a - b);
  return [
    { name: 'Frågor och beröm', lines: [ASK_SET, ASK_READ, ...PRAISE, PRAISE_LATE, ALMOST] },
    { name: 'Ställ klockan', lines: tasks.map(({ a, T }) => setLine(a, T)) },
    { name: 'Läs klockan', lines: ACTIVITIES.map(readLine) },
    { name: 'Tiderna', lines: times.map(sayTime) },
    { name: 'Så här ser det ut', lines: times.map(revealLine) },
    // hints: for every right time, a wrong long hand and a wrong short hand
    { name: 'Ledtrådar', lines: tasks.flatMap(({ T }) => [hint(T, norm(T + 15)), hint(T, norm(T + 60))]) },
    { name: 'Ny nivå', lines: LEVELS.slice(1).map((_, i) => levelUpLine(i + 1)) },
  ].map((g) => ({ ...g, lines: [...new Set(g.lines)] }));
}
/** All sentences the clock game can say, each once. */
export const voiceLines = (): string[] => [...new Set(voiceGroups().flatMap((g) => g.lines))];
