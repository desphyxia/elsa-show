// The logic of the nine learning games after Klockan (tools/site/games/*.ts): what the rounds ask is always
// answerable, and everything the games can say is in the voice list the narrator records.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seasonOfMonth, MONTHS } from '../tools/site/games/arstid';
import { task as bakeTask } from '../tools/site/games/bageri';
import { count, numberWord } from '../tools/site/games/common';
import { coinsFor, task as shopTask } from '../tools/site/games/godis';
import { DRESS, CLOTHES, outfitFor, tempLine, TEMPS } from '../tools/site/games/klader';
import { rhythm, sameRhythm, tune } from '../tools/site/games/musik';
import { DIRS, foundLine, hereLine, hunts, SPOTS, step } from '../tools/site/games/skatt';
import { PLANETS, SHAPES, SKY } from '../tools/site/games/stjarn';
import { allVoiceLines, VOICED } from '../tools/site/games/voices';

/** A repeatable stand-in for Math.random. */
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

test('numbers are said as words up to thirty', () => {
  assert.equal(numberWord(7), 'sju');
  assert.equal(count(1), 'Ett.');
  assert.equal(count(20), 'Tjugo.');
  assert.equal(count(28), 'Tjugoåtta.');
  assert.equal(count(30), 'Trettio.');
});

/** Whether some of the coins add up to exactly n. */
const canPay = (n: number, coins: number[]): boolean => n === 0 || (coins.length > 0 && (canPay(n - coins[0], coins.slice(1)) || canPay(n, coins.slice(1))));

test('Godisbutiken: the fewest coins, and the purse can always pay the price', () => {
  assert.deepEqual(coinsFor(17, [1, 5, 10]), [10, 5, 1, 1]);
  assert.deepEqual(coinsFor(4, [1, 5]), [1, 1, 1, 1]);
  const rng = seeded(7);
  for (let level = 1; level <= 5; level++) {
    for (let i = 0; i < 200; i++) {
      const t = shopTask(level, rng);
      if (t.paid) { assert.ok(t.price >= 1 && t.price < t.paid); continue; }
      assert.ok(canPay(t.price, t.purse), `level ${level}: ${t.price} kr from ${t.purse}`);
    }
  }
});

test('Bageriet: the buns always share out evenly, and there are never too many', () => {
  const rng = seeded(3);
  for (let level = 1; level <= 5; level++) {
    for (let i = 0; i < 100; i++) {
      const t = bakeTask(level, rng);
      if (t.put != null) { assert.ok(t.put >= 1 && t.put <= 10); continue; }
      assert.equal(t.plates, level - 1);
      assert.equal(t.total! % t.plates!, 0);
      assert.ok(t.total! <= 12);
    }
  }
});

test('Skattjakten: every level has many hunts, each going the way it says', () => {
  for (let level = 1; level <= 4; level++) {
    const hs = hunts(level);
    assert.ok(hs.length >= 20, `level ${level} has ${hs.length} hunts`);
    for (const h of hs) {
      assert.notEqual(h.to, h.from);
      if (h.dirs.length === 1) {
        const { dx, dy } = DIRS[h.dirs[0]];
        assert.ok((h.to.x - h.from.x) * dx + (h.to.y - h.from.y) * dy > 0);
      }
    }
  }
  const sv = SPOTS.find((s) => s.id === 'hamnstaden')!;
  const up = step(sv, 'upp');
  if (up) assert.ok(up.y < sv.y);
  const lines = new Set(allVoiceLines());
  for (const s of SPOTS) { assert.ok(lines.has(hereLine(s)), hereLine(s)); assert.ok(lines.has(foundLine(s)), foundLine(s)); }
});

test('Musikrummet: tunes never repeat a key three times, and a rhythm is known at any steady tempo', () => {
  const rng = seeded(11);
  for (let i = 0; i < 200; i++) {
    const t = tune(6, 3, rng);
    assert.equal(t.length, 6);
    for (let k = 2; k < t.length; k++) assert.ok(!(t[k] === t[k - 1] && t[k] === t[k - 2]));
    assert.ok(rhythm(4, rng).includes(0.5));
  }
  assert.ok(sameRhythm([0.6, 0.3, 0.3], [1, 0.5, 0.5]));
  assert.ok(sameRhythm([0.92, 0.5, 0.42], [1, 0.5, 0.5]), 'a little uneven is fine');
  assert.ok(!sameRhythm([0.6, 0.6, 0.3], [1, 0.5, 0.5]));
  assert.ok(!sameRhythm([0.6, 0.3], [1, 0.5, 0.5]));
});

test('Årstidsländerna: each month is in its season', () => {
  const at = (m: string) => seasonOfMonth(MONTHS.indexOf(m)).is;
  assert.equal(at('december'), 'vinter');
  assert.equal(at('februari'), 'vinter');
  assert.equal(at('mars'), 'vår');
  assert.equal(at('juni'), 'sommar');
  assert.equal(at('september'), 'höst');
});

test('Stjärntornet: the shapes have the corners they are said to have, and the star pictures join up', () => {
  for (const s of SHAPES) if (s.pts.length) assert.equal(s.pts.length, s.corners, s.name);
  assert.ok(SHAPES.some((s) => s.name === 'hexagon') && SHAPES.some((s) => s.name === 'parallellogram'));
  assert.deepEqual(PLANETS.map((p) => p.name), ['Merkurius', 'Venus', 'Jorden', 'Mars', 'Jupiter', 'Saturnus', 'Uranus', 'Neptunus']);
  for (const c of SKY) {
    assert.ok(c.path.every((i) => i >= 0 && i < c.stars.length), c.name);
    assert.ok(c.extra.flat().every((i) => i >= 0 && i < c.stars.length), c.name);
  }
});

test('Klädkammaren: plus and minus degrees, and clothes for the weather', () => {
  assert.equal(tempLine(-5), 'Det är fem minusgrader.');
  assert.equal(tempLine(0), 'Det är noll grader.');
  assert.equal(tempLine(15), 'Det är femton plusgrader.');
  assert.equal(outfitFor(-10).id, 'kallt');
  assert.equal(outfitFor(10).id, 'svalt');
  assert.equal(outfitFor(25).id, 'varmt');
  assert.ok(TEMPS.every((t) => t % 5 === 0));
  const ids = new Set(CLOTHES.map((c) => c.id));
  for (const d of Object.values(DRESS)) for (const id of [...d.need, ...d.may]) assert.ok(ids.has(id), id);
});

test('every game with a voice is in the voice list once, with no empty or broken sentence', () => {
  assert.equal(new Set(VOICED.map((g) => g.id)).size, VOICED.length);
  for (const id of ['godis', 'bageri', 'gard', 'skola', 'skatt', 'arstid', 'musik', 'stjarn', 'klader', 'gemensamt']) assert.ok(VOICED.some((g) => g.id === id), id);
  for (const l of allVoiceLines()) assert.ok(l.trim() && !/undefined|NaN|\$\{| {2}/.test(l), JSON.stringify(l));
});
