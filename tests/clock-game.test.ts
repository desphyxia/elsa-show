import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS, angleOf, digital, pickHand, dragHour, dragMinute, hourAngle, makeTask, minuteAngle, readOptions, sayTime, timeWords } from '../tools/site/games/clock-logic';

const t = (h: number, m: number) => h * 60 + m;

test('Swedish clock words, with half past and quarter to said with the next hour', () => {
  assert.equal(timeWords(t(3, 0)), 'klockan tre');
  assert.equal(timeWords(t(0, 0)), 'klockan tolv');
  assert.equal(timeWords(t(1, 0)), 'klockan ett');
  assert.equal(timeWords(t(3, 15)), 'kvart över tre');
  assert.equal(timeWords(t(3, 30)), 'halv fyra');
  assert.equal(timeWords(t(3, 45)), 'kvart i fyra');
  assert.equal(timeWords(t(11, 30)), 'halv tolv');
  assert.equal(timeWords(t(11, 45)), 'kvart i tolv');
  assert.equal(timeWords(t(12, 30)), 'halv ett');
  assert.equal(sayTime(t(7, 30)), 'Klockan är halv åtta.');
  assert.equal(sayTime(t(8, 0)), 'Klockan är åtta.');
});

test('the answer buttons show the time in digits', () => {
  assert.equal(digital(t(3, 0)), '3:00');
  assert.equal(digital(t(3, 30)), '3:30');
  assert.equal(digital(t(0, 45)), '12:45');
  assert.equal(digital(t(11, 15)), '11:15');
});

test('grabbing a hand: where both overlap, the short one is taken along its length', () => {
  // twelve o'clock: both hands point up
  assert.equal(pickHand(t(12, 0), 0, 40), 'hour');
  assert.equal(pickHand(t(12, 0), 2, 60), 'hour');
  assert.equal(pickHand(t(12, 0), 0, 90), 'minute');
  // 3:15 — the hour hand a little past three, the minute hand on three
  assert.equal(pickHand(t(3, 15), 92, 30), 'hour');
  assert.equal(pickHand(t(3, 15), 90, 95), 'minute');
  // apart: each hand is taken all along it
  assert.equal(pickHand(t(3, 30), 180, 30), 'minute');
  assert.equal(pickHand(t(3, 30), 105, 50), 'hour');
  // away from both: inner face the short hand, outer the long one
  assert.equal(pickHand(t(3, 30), 300, 30), 'hour');
  assert.equal(pickHand(t(3, 30), 300, 100), 'minute');
});

test('the hands: the hour hand moves on between the hours', () => {
  assert.equal(minuteAngle(t(3, 15)), 90);
  assert.equal(hourAngle(t(3, 0)), 90);
  assert.equal(hourAngle(t(3, 30)), 105);
  assert.equal(Math.round(angleOf(1, 0)), 90);
  assert.equal(Math.round(angleOf(0, 1)), 180);
  assert.equal(Math.round(angleOf(-1, 0)), 270);
});

test('dragging the long hand past twelve carries the hour', () => {
  assert.equal(dragMinute(t(3, 50), 0), t(4, 0));
  assert.equal(dragMinute(t(4, 5), 330), t(3, 55));
  assert.equal(dragMinute(t(3, 0), 181), t(3, 30));
  assert.equal(dragMinute(t(0, 5), 330), t(11, 55));
});

test('dragging the short hand sets the hour and keeps the minutes', () => {
  assert.equal(dragHour(t(3, 0), 120), t(4, 0));
  assert.equal(dragHour(t(3, 30), 135), t(4, 30));
  assert.equal(dragHour(t(3, 30), 15), t(0, 30));
});

test('tasks keep to their level and reading tasks offer the right answer', () => {
  let seed = 7;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const lv of LEVELS) {
    const allowed = new Set(lv.minutes.map(([m]) => m));
    for (let n = 0; n < 60; n++) {
      const task = makeTask(lv.id, n, rng);
      assert.ok(allowed.has(task.T % 60), `level ${lv.id} minute ${task.T % 60}`);
      assert.ok(task.hour24 >= task.activity.from && task.hour24 <= task.activity.to);
      if (task.mode === 'read') {
        assert.equal(task.options!.length, 3);
        assert.equal(new Set(task.options!.map(timeWords)).size, 3);
        assert.ok(task.options!.includes(task.T));
      }
    }
  }
  assert.equal(readOptions(t(3, 30), LEVELS[1]).length, 3);
});

test('every task happens in a place that exists', async () => {
  const { BACKGROUNDS } = await import('../src/backgrounds/index');
  const { ACTIVITIES } = await import('../tools/site/games/clock-logic');
  for (const a of ACTIVITIES) assert.ok(BACKGROUNDS[a.place], a.place);
});

test('everything any game says has a recording by the narrator', async () => {
  const fs = await import('node:fs');
  const { VOICED, allVoiceLines } = await import('../tools/site/games/voices');
  const { voiceLines } = await import('../tools/site/games/clock-logic');
  assert.equal(new Set(VOICED.map((g) => g.id)).size, VOICED.length);
  assert.ok(voiceLines().every((l) => allVoiceLines().includes(l)));
  const manifest = JSON.parse(fs.readFileSync(new URL('../assets/site-voice/manifest.json', import.meta.url), 'utf8'));
  const missing = allVoiceLines().filter((l) => !manifest[l] || !fs.existsSync(new URL(`../assets/site-voice/${manifest[l]}`, import.meta.url)));
  assert.deepEqual(missing, []);
});
