// The episodes on the children's site (tools/site/episodes.ts): the shelf's list and the subtitles from a timeline.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { numberOf, shelfTitle, subtitles, upsert, wrap, type Episode } from '../tools/site/episodes';

const ep = (id: string, title = id): Episode => ({ id, n: numberOf(id), title, seconds: 60, bytes: 1, published: '2026-12-12', subtitles: true });

test('the shelf title drops the series name, and the number comes from the id', () => {
  assert.equal(shelfTitle('Elsas Vinterland: Var är Olofs morot?'), 'Var är Olofs morot?');
  assert.equal(shelfTitle('Grattis, Anna!'), 'Grattis, Anna!');
  assert.equal(numberOf('ep04'), 4);
});

test('publishing again replaces the entry and keeps the series in order', () => {
  const list = upsert(upsert(upsert([], ep('ep04')), ep('ep01')), ep('ep04', 'Ny'));
  assert.deepEqual(list.map((e) => [e.id, e.title]), [['ep01', 'ep01'], ['ep04', 'Ny']]);
});

test('a long line is broken into two rows near the middle', () => {
  assert.equal(wrap('Jag vet inte. Prova!'), 'Jag vet inte. Prova!');
  assert.equal(wrap('Elsa! Kan man titta på annat än stjärnor med min kikare?'), 'Elsa! Kan man titta på annat\nän stjärnor med min kikare?');
});

test('subtitles: one cue per line, a chorus once, never running into the next line', () => {
  const vtt = subtitles({
    fps: 30,
    audio: [
      { src: 'a', from: 30, durationInFrames: 60, character: 'anna', text: 'Hej!' },
      { src: 'b', from: 105, durationInFrames: 30, character: 'anna', text: 'SVEN!' },
      { src: 'c', from: 105, durationInFrames: 45, character: 'elsa', text: 'SVEN!' },
    ],
  });
  assert.equal(vtt, ['WEBVTT', '', '1', '00:00:01.000 --> 00:00:03.450', 'Hej!', '', '2', '00:00:03.500 --> 00:00:05.600', 'SVEN!', ''].join('\n'));
});

test('every listed episode has its poster, and its subtitles if it has any, in episodes/', () => {
  const dir = path.resolve(import.meta.dirname, '..', 'episodes');
  const file = path.join(dir, 'episodes.json');
  const list: Episode[] = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  for (const e of list) for (const ext of e.subtitles ? ['jpg', 'vtt'] : ['jpg']) assert.ok(fs.existsSync(path.join(dir, `${e.id}.${ext}`)), `${e.id}.${ext}`);
});
