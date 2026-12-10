// What every game says the same way (recorded once, used by all): praise, "not quite", stepping up or down a level,
// and the numbers, said one at a time while the child counts. Node-safe (no page code): tools/site-voice.ts reads it.

export const PRAISE = ['Rätt!', 'Precis!', 'Jättebra!', 'Snyggt!'];
export const PRAISE_LATE = 'Nu blev det rätt!';
export const ALMOST = 'Nästan!';
export const TRY_AGAIN = 'Försök igen!';
export const LEVEL_UP = 'Du klarade det! Nu blir det lite svårare.';
export const LEVEL_DOWN = 'Vi provar något lite lättare.';
export const SHOW = 'Så här ska det vara.';

const WORDS = ['noll', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv', 'tretton', 'fjorton',
  'femton', 'sexton', 'sjutton', 'arton', 'nitton', 'tjugo', ...['ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio'].map((w) => `tjugo${w}`), 'trettio'];
/** A number as a word (0–30): "ett", "två", … "tjugoåtta" */
export const numberWord = (n: number) => WORDS[n] ?? String(n);
/** A number said on its own while counting: "Ett.", "Två.", … */
export const count = (n: number) => `${numberWord(n)[0].toUpperCase()}${numberWord(n).slice(1)}.`;
/** "en"/"ett" before a noun: en bulle, ett äpple; other numbers as words. */
export const amount = (n: number, neuter = false) => (n === 1 ? (neuter ? 'ett' : 'en') : numberWord(n));

export function voiceGroups(): { name: string; lines: string[] }[] {
  return [
    { name: 'Beröm och hjälp', lines: [...PRAISE, PRAISE_LATE, ALMOST, TRY_AGAIN, SHOW] },
    { name: 'Nivåer', lines: [LEVEL_UP, LEVEL_DOWN] },
    { name: 'Räkna', lines: Array.from({ length: 31 }, (_, n) => count(n)) },
  ];
}
