// Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BACKGROUNDS } from '../src/backgrounds';
import { CHARACTERS } from '../src/characters';
import { charShape, mouthTrack } from '../src/lipsync';
import { ACTIONS } from '../src/motion';
import { renderFrame } from '../src/render/frame';
import { expressionState, renderCharacter } from '../src/rig/render';
import { EXPRESSIONS, EXTRA_MOUTHS, MOUTH_SHAPES } from '../src/rig/types';
import { Script } from '../src/script/schema';
import { buildTimeline } from '../src/timeline/build';
import { fakeTimings, estimateDuration } from '../src/tts/fake';

/** Cheap well-formedness check: no duplicate attributes, balanced tags. */
function assertWellFormed(svg: string, what: string) {
  for (const m of svg.matchAll(/<([a-zA-Z]+)((?:\s+[^\s=>]+="[^"]*")*)\s*\/?>/g)) {
    const names = [...m[2].matchAll(/([^\s=]+)="/g)].map((x) => x[1]);
    assert.equal(new Set(names).size, names.length, `${what}: duplicate attribute in <${m[1]}${m[2]}>`);
  }
  const opens = (svg.match(/<[a-zA-Z][^>]*[^/]>/g) ?? []).length + (svg.match(/<[a-zA-Z]+>/g) ?? []).length * 0;
  const closes = (svg.match(/<\/[a-zA-Z]+>/g) ?? []).length;
  assert.equal(opens, closes, `${what}: unbalanced tags`);
}

const proto = Script.parse({
  title: 'test',
  scenes: [
    {
      background: 'snowy-hill',
      cast: [{ character: 'elsa', x: 0.3 }, { character: 'olof', x: 0.7 }],
      beats: [
        { type: 'line', character: 'olof', text: 'Hej Elsa!', action: 'wave' },
        { type: 'pause', seconds: 1 },
        { type: 'action', character: 'elsa', action: 'jump' },
        { type: 'line', character: 'elsa', text: 'Hej Olof, vad kul!', expression: 'glad' },
      ],
    },
  ],
});
const fakeAudio = (text: string) => {
  const d = estimateDuration(text);
  return { audio: 'x.wav', durationSec: d, timings: fakeTimings(text, d) };
};
const lineText = (si: number, bi: number) => {
  const b = proto.scenes[si].beats[bi];
  return b.type === 'line' ? b.text : '';
};

test('every character, mouth, eye state and expression renders well-formed SVG', () => {
  for (const rig of Object.values(CHARACTERS)) {
    for (const m of [...MOUTH_SHAPES, ...EXTRA_MOUTHS]) assertWellFormed(renderCharacter(rig, { mouth: m }), `${rig.id}/${m}`);
    for (const e of EXPRESSIONS) assertWellFormed(renderCharacter(rig, expressionState(rig, e)), `${rig.id}/${e}`);
    assertWellFormed(renderCharacter(rig, { blink: true }), `${rig.id}/blink`);
    for (const pose of Object.keys(rig.poses)) assertWellFormed(renderCharacter(rig, { pose: rig.poses[pose] }), `${rig.id}/${pose}`);
  }
  for (const bg of Object.values(BACKGROUNDS)) assertWellFormed(bg.render(3.3, 1920, 1080), bg.id);
});

test('lip sync maps Swedish letters to mouth shapes', () => {
  assert.equal(charShape('a', 'rest'), 'a');
  assert.equal(charShape('ä', 'rest'), 'a');
  assert.equal(charShape('å', 'rest'), 'o');
  assert.equal(charShape('ö', 'rest'), 'u');
  assert.equal(charShape('M', 'rest'), 'mbp');
  assert.equal(charShape('!', 'a'), 'rest');
  const track = mouthTrack(fakeTimings('Hej Elsa!', 1.2), 30, 36);
  assert.equal(track.length, 36);
  assert.ok(track.includes('e') && track.includes('a'));
  assert.equal(track[track.length - 1], 'rest');
});

test('timeline is derived from audio lengths, pauses and actions', () => {
  const tl = buildTimeline(proto, (si, bi) => fakeAudio(lineText(si, bi)));
  const [l1, l2] = tl.audio;
  const gap = Math.round(proto.settings.gapAfterLine * 30);
  const jump = tl.actions.find((a) => a.action === 'jump')!;
  const fr = (sec: number) => Math.round(sec * 30);
  assert.equal(l1.from, fr(proto.settings.leadIn));
  assert.equal(jump.from, l1.from + l1.durationInFrames + gap + 30); // + 1 s pause
  assert.equal(l2.from, jump.from + jump.durationInFrames);
  assert.equal(tl.durationInFrames, l2.from + l2.durationInFrames + gap + fr(proto.settings.tail));
  // longer audio pushes everything after it
  const tl2 = buildTimeline(proto, (si, bi) => ({ ...fakeAudio(lineText(si, bi)), durationSec: fakeAudio(lineText(si, bi)).durationSec + 1 }));
  assert.equal(tl2.audio[1].from, l2.from + 30);
});

test('frames render deterministically and well-formed', () => {
  const tl = buildTimeline(proto, (si, bi) => fakeAudio(lineText(si, bi)));
  for (const f of [0, 31, 70, tl.durationInFrames - 1]) {
    const a = renderFrame(tl, f);
    assert.equal(a, renderFrame(tl, f));
    assertWellFormed(a, `frame ${f}`);
  }
});

test('schema rejects unknown things and non-speaking lines', () => {
  const bad = (beat: object, cast = [{ character: 'elsa', x: 0.5 }]) =>
    Script.safeParse({ title: 't', scenes: [{ background: 'snowy-hill', cast, beats: [beat] }] }).success;
  assert.equal(bad({ type: 'line', character: 'drake', text: 'Hej' }), false);
  assert.equal(bad({ type: 'action', character: 'elsa', action: 'dance' }), false);
  assert.equal(bad({ type: 'line', character: 'sven', text: 'Hej' }, [{ character: 'sven', x: 0.5 }]), false);
  assert.equal(bad({ type: 'line', character: 'olof', text: 'Hej' }), false); // not in cast
  assert.equal(bad({ type: 'line', character: 'elsa', text: 'a '.repeat(50) }), false); // too long
  assert.equal(bad({ type: 'line', character: 'elsa', text: 'Hej!' }), true);
  assert.ok(ACTIONS.length >= 4);
});

test('TTS glitch guard flags one stretched sound but allows intentional long sounds', async () => {
  const { isGlitchy, longestLetter } = await import('../src/tts');
  const take = (chars: [string, number][]) => {
    let t = 0;
    return { timings: chars.map(([c, d]) => ({ char: c, start: t, end: (t += d) })) };
  };
  const normal = take([...'Hej Elsa!'].map((c) => [c, 0.08] as [string, number]));
  assert.equal(isGlitchy(normal), false);
  const stretched = take([['S', 0.1], ['v', 0.08], ['e', 2.5], ['n', 0.08]]);
  assert.equal(isGlitchy(stretched), true);
  assert.ok(longestLetter(stretched) > 2);
  const wiii = take([['W', 0.1], ['i', 0.7], ['i', 0.7], ['i', 0.7], ['!', 0.1]]);
  assert.equal(isGlitchy(wiii), false);
  const ellipsis = take([['I', 0.1], ['n', 0.9], ['…', 0.3]]);
  assert.equal(isGlitchy(ellipsis), false);
});
