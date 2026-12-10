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
  const opens = (svg.match(/<[a-zA-Z][\w:-]*(\s[^>]*)?>/g) ?? []).filter((tag) => !tag.endsWith('/>')).length;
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

test('every character, mouth, eye state and expression renders well-formed SVG', async () => {
  for (const rig of Object.values(CHARACTERS)) {
    for (const m of [...MOUTH_SHAPES, ...EXTRA_MOUTHS]) assertWellFormed(renderCharacter(rig, { mouth: m }), `${rig.id}/${m}`);
    for (const e of EXPRESSIONS) assertWellFormed(renderCharacter(rig, expressionState(rig, e)), `${rig.id}/${e}`);
    assertWellFormed(renderCharacter(rig, { blink: true }), `${rig.id}/blink`);
    for (const pose of Object.keys(rig.poses)) assertWellFormed(renderCharacter(rig, { pose: rig.poses[pose] }), `${rig.id}/${pose}`);
  }
  const { renderFlat } = await import('../src/backgrounds');
  for (const bg of Object.values(BACKGROUNDS)) assertWellFormed(renderFlat(bg, 3.3, 1920, 1080), bg.id);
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
  assert.equal(bad({ type: 'action', character: 'elsa', action: 'flyga' }), false);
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
  // a doubled letter in an ordinary word is checked ("till" with a 1 s "l")…
  const till = take([['t', 0.08], ['i', 0.08], ['l', 1.0], ['l', 0.08]]);
  assert.equal(isGlitchy(till), true);
  // …but a short sound word may hold its doubled letter ("Hmm")
  const hmm = take([['H', 0.1], ['m', 0.8], ['m', 0.8], ['.', 0.1]]);
  assert.equal(isGlitchy(hmm), false);
});

test('TTS glitch guard hears a garbled sound inside a pause, but not silence or an intentional "Wiii!"', async () => {
  const { loudPause } = await import('../src/tts');
  const sr = 16000;
  // 'Vakna! Det' with the "!" lasting 1.2 s; the audio inside the pause is either silent or a loud hum
  const timings = (pause: number) => {
    let t = 0;
    return [...'Vakna! Det'].map((c) => ({ char: c, start: t, end: (t += c === '!' ? pause : 0.08) }));
  };
  const audio = (loudFrom: number, loudTo: number, len: number) => {
    const x = new Float32Array(Math.ceil(len * sr));
    for (let i = 0; i < x.length; i++) {
      const s = i / sr;
      const voiced = s < 0.4 || (s >= loudFrom && s < loudTo) || s >= 1.6;
      x[i] = voiced ? 0.4 * Math.sin((2 * Math.PI * 220 * i) / sr) : 0;
    }
    return x;
  };
  assert.ok(loudPause({ timings: timings(1.2) }, audio(0, 0, 2)) < 0.1); // a real, silent pause
  assert.ok(loudPause({ timings: timings(1.2) }, audio(0.4, 1.6, 2)) > 1); // a garbled sound where the pause should be
  let t = 0;
  const wiii = [...'Wiiii!'].map((c) => ({ char: c, start: t, end: (t += c === '!' ? 1 : 0.1) }));
  assert.equal(loudPause({ timings: wiii }, audio(0, 2, 2)), 0); // the long "i" spills into the "!": intentional
  // quieter extra words mumbled into a pause: short bits, but together over half a second
  const { pauseSound } = await import('../src/tts');
  const mumble = new Float32Array(2 * sr);
  for (let i = 0; i < mumble.length; i++) {
    const s = i / sr;
    const voiced = s < 0.4 || (s >= 0.6 && s < 0.9) || (s >= 1.1 && s < 1.4) || s >= 1.6;
    mumble[i] = voiced ? 0.12 * Math.sin((2 * Math.PI * 220 * i) / sr) * (s < 0.4 || s >= 1.6 ? 3 : 1) : 0;
  }
  const p = pauseSound({ timings: timings(1.2) }, mumble);
  assert.ok(p.loud < 0.5 && p.voiced > 0.5, JSON.stringify(p));
});

test('moves: duration from distance and speed, positions follow, Sven mirrors when walking right', async () => {
  const { motionTracks } = await import('../src/render/motion-cache');
  const s = Script.parse({
    title: 'moves',
    scenes: [
      {
        background: 'snowy-hill',
        cast: [{ character: 'elsa', x: -0.2 }, { character: 'sven', x: 0.8 }],
        beats: [
          { type: 'move', character: 'elsa', to: 0.4 },
          { type: 'move', character: 'sven', to: { character: 'elsa', side: 'right' }, gait: 'run' },
          { type: 'move', character: 'sven', to: 'off-right' },
        ],
      },
    ],
  });
  const tl = buildTimeline(s, () => fakeAudio('x'));
  const [m1, m2, m3] = tl.moves;
  assert.equal(m2.from, m1.from + m1.durationInFrames); // moves wait by default
  const { defaultGap } = await import('../src/timeline/build');
  assert.ok(Math.abs(m2.x1 - (0.4 + defaultGap('sven', 'elsa', 1920, 1080))) < 1e-6); // next to Elsa, width-aware gap
  assert.equal(m2.gait, 'gallop'); // Sven runs by galloping
  const tr = motionTracks(tl);
  const end = tl.durationInFrames - 1;
  assert.ok(Math.abs(tr.get('elsa')!.x[end] - 0.4) < 1e-3);
  assert.ok(tr.get('elsa')!.x[0] < 0); // starts off-stage
  assert.equal(tr.get('sven')!.heading[m3.from + 5], 1); // walking right
  assert.equal(tr.get('sven')!.heading[m2.from + 5], -1); // walking left
  for (const f of [m1.from + 10, m2.from + 10, end]) assertWellFormed(renderFrame(tl, f), `move frame ${f}`);
});

test('every action renders for every character', async () => {
  const { ACTIONS: all } = await import('../src/motion');
  for (const id of Object.keys(CHARACTERS)) {
    const beats = all.map((a) => ({ type: 'action', character: id, action: a }));
    const tl = buildTimeline(Script.parse({ title: id, scenes: [{ background: 'snowy-hill', cast: [{ character: id, x: 0.5 }], beats }] }), () => fakeAudio('x'));
    for (const a of tl.actions) assertWellFormed(renderFrame(tl, a.from + Math.floor(a.durationInFrames / 2)), `${id}/${a.action}`);
  }
});

test('a prop can ride along with a character (a sled under its riders), tilted on a slope', async () => {
  const { propStateAt } = await import('../src/render/frame');
  const cast = [{ character: 'kristoffer', x: 0.5 }];
  const beats = [
    { type: 'prop', id: 'pulka', prop: 'old-sled', follow: { character: 'kristoffer', dx: -0.2 }, layer: 'front' },
    { type: 'move', character: 'kristoffer', to: 1.1, gait: 'slide', seconds: 2 },
  ];
  const tl = buildTimeline(Script.parse({ title: 'pulka', scenes: [{ background: 'backen', cast, beats }] }), () => fakeAudio('x'));
  const st = propStateAt(tl.props[0].events, tl.props[0].events[0].from + 1)!;
  assert.deepEqual(st.follow, { character: 'kristoffer', dx: -0.2, tilt: true });
  const end = tl.moves[0].from + tl.moves[0].durationInFrames;
  const svg = renderFrame(tl, end - 20);
  assertWellFormed(svg, 'sled on the slope');
  assert.match(svg, /rotate\(|matrix\(/);
});

test('mirrorPose swaps sides and flips rotation', async () => {
  const { mirrorPose } = await import('../src/motion');
  const m = mirrorPose({ 'arm-r-upper': { rot: -80 }, 'brow-l': { rot: 5, dx: 2 }, 'leg-fl': { rot: 3 } });
  assert.deepEqual(m['arm-l-upper'], { rot: 80, dx: -0 });
  assert.equal(m['brow-r'].rot, -5);
  assert.ok('leg-fl' in m); // Sven's legs are not left/right pairs
});

test('every spell renders, the bridge carries walkers, and creatures appear by magic', async () => {
  const { SPELLS } = await import('../src/fx');
  const { motionTracks, presenceAt } = await import('../src/render/motion-cache');
  const beats: object[] = SPELLS.map((spell) => ({
    type: 'magic', character: 'elsa', spell, toward: 'right',
    ...(spell === 'iceBridge' ? { id: 'bro', from: 0.4, to: 0.8 } : {}),
    ...(spell === 'iceSlide' ? { id: 'kana', from: -0.3, to: 0.6 } : {}),
    ...(spell === 'snowCreature' ? { creature: 'snowhare' } : {}),
    ...(spell === 'frostWriting' ? { text: 'Hej', at: 0.5, height: 0.3 } : {}),
    ...(spell === 'frostWave' ? { from: 0.5, to: 0.9 } : {}),
  }));
  beats.push({ type: 'move', character: 'olof', to: 0.95, gait: 'slide', on: 'bro' });
  const tl = buildTimeline(
    Script.parse({ title: 'magic', scenes: [{ background: 'snowy-hill', cast: [{ character: 'elsa', x: 0.25 }, { character: 'olof', x: 0.35 }, { character: 'snowhare', x: 0.7, hidden: true }], beats }] }),
    () => fakeAudio('x'),
  );
  assert.equal(tl.fx.length, SPELLS.length);
  for (const f of tl.fx) for (const u of [0.3, 0.8, 1.5]) assertWellFormed(renderFrame(tl, Math.min(tl.durationInFrames - 1, f.from + Math.round(f.durationInFrames * u))), `${f.kind}@${u}`);
  // Elsa makes a casting pose for each spell
  assert.ok(tl.actions.filter((a) => a.character === 'elsa').length >= SPELLS.length);
  // the snow hare is hidden until the snowCreature spell brings it to life
  const sc = tl.fx.find((f) => f.kind === 'snowCreature')!;
  assert.equal(presenceAt(tl, 'snowhare', sc.from).visible, false);
  assert.equal(presenceAt(tl, 'snowhare', sc.from + sc.durationInFrames).visible, true);
  // Olof is lifted while crossing the middle of the bridge
  const m = tl.moves.find((x) => x.on === 'bro')!;
  const tr = motionTracks(tl).get('olof')!;
  const mid = m.from + Math.round(m.durationInFrames * 0.45);
  assert.ok(tr.yOff[mid] < -50, `expected Olof up on the bridge, got ${tr.yOff[mid]}`);
});

test('places, terrain, props and camera shots', async () => {
  const { motionTracks } = await import('../src/render/motion-cache');
  const { cameraTrack } = await import('../src/render/camera');
  const { PROPS } = await import('../src/props');
  for (const id of Object.keys(PROPS)) assertWellFormed(PROPS[id].svg, `prop ${id}`);
  const tl = buildTimeline(
    Script.parse({
      title: 'world',
      scenes: [
        {
          background: 'hill',
          cast: [{ character: 'elsa', x: 0.2 }, { character: 'sven', x: 0.85 }],
          beats: [
            { type: 'prop', id: 'm', prop: 'christmas-carrot', x: 0.3 },
            { type: 'camera', shot: 'close', on: 'elsa' },
            { type: 'pause', seconds: 2 },
            { type: 'prop', id: 'm', attach: { character: 'sven', part: 'head', at: [214, 318] } },
            { type: 'camera', shot: 'wide' },
            { type: 'move', character: 'elsa', to: 1.25 },
          ],
        },
        { background: 'stream', transition: 'snowflake', cast: [{ character: 'olof', x: 0.3 }], beats: [{ type: 'pause', seconds: 1 }] },
      ],
    }),
    () => fakeAudio('x'),
  );
  const tr = motionTracks(tl).get('elsa')!;
  assert.ok(tr.yOff[0] < -300, 'Elsa stands up on the hilltop');
  const m = tl.moves[0];
  assert.ok(Math.abs(tr.yOff[m.from + m.durationInFrames]) < 5, 'and walks down to the valley floor');
  const { cameraAt } = await import('../src/render/camera');
  const cam = cameraTrack(tl);
  const close = tl.cameras[0].from + 50;
  // the camera never zooms in, and it holds still while nobody walks (a close-up is not a zoom)
  assert.ok(cam.every((c) => c.zoom <= 1 + 1e-9));
  const still = cam.slice(tl.cameras[0].from, m.from).map((c) => c.cx);
  assert.ok(Math.max(...still) - Math.min(...still) < 1, 'holds still while nobody moves');
  const inView = (id: string, f: number) => {
    const x = motionTracks(tl).get(id)!.x[f] * tl.width;
    const c = cameraAt(tl, tl.fx, f, 0.9 * tl.height);
    return Math.abs(x - c.cx) < tl.width / (2 * c.zoom);
  };
  assert.ok(inView('elsa', close) && inView('sven', close), 'everyone on stage stays in the picture');
  assert.equal(tl.props.length, 1);
  assert.equal(tl.scenes[1].transition, 'snowflake');
  for (const f of [0, close, tl.cameras[1].from + 5, m.from + 20, tl.scenes[1].from - 3, tl.scenes[1].from + 2, tl.durationInFrames - 1])
    assertWellFormed(renderFrame(tl, f), `world frame ${f}`);
});

test('every prop passes the style check, and the check catches off-style props', async () => {
  const { PROPS } = await import('../src/props');
  const { lintPropSvg } = await import('../src/props/lint');
  for (const p of Object.values(PROPS)) if (!p.view) assert.deepEqual(lintPropSvg(p.svg), [], `prop ${p.id}`);
  const bad = lintPropSvg('<image href="http://x/y.png"/><circle r="9000" fill="#00FF00" stroke="black"/>');
  const rules = new Set(bad.map((i) => i.rule));
  for (const r of ['elements', 'safety', 'palette', 'outline', 'size']) assert.ok(rules.has(r), `expected a ${r} issue`);
});

test('soundtrack: deterministic, dips under dialogue, footsteps and magic make sound', async () => {
  const { buildSoundtrack, peak } = await import('../src/audio/soundtrack');
  const s = Script.parse({
    title: 'sound',
    scenes: [
      {
        background: 'snowy-hill',
        cast: [{ character: 'elsa', x: 0.2 }, { character: 'sven', x: 0.8 }],
        beats: [
          { type: 'music', cue: 'morning' },
          { type: 'move', character: 'elsa', to: 0.4 },
          { type: 'line', character: 'elsa', text: 'Hej Sven, vad gör du?' },
          { type: 'sfx', sound: 'snort', character: 'sven' },
          { type: 'magic', character: 'elsa', spell: 'snowflakes', toward: 'right' },
        ],
      },
    ],
  });
  const tl = buildTimeline(s, () => fakeAudio('Hej Sven, vad gör du?'));
  const a = buildSoundtrack(tl);
  const b = buildSoundtrack(tl);
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i += 997) assert.equal(a.l[i], b.l[i]);
  assert.ok(peak(a) > 0.05 && peak(a) < 0.95, `peak ${peak(a)}`);
  const rms = (from: number, to: number) => {
    let sum = 0;
    const i0 = Math.round(from * 44100);
    const i1 = Math.round(to * 44100);
    for (let i = i0; i < i1; i++) sum += a.l[i] * a.l[i];
    return Math.sqrt(sum / (i1 - i0));
  };
  const line = tl.audio[0];
  const during = rms(line.from / 30 + 0.2, (line.from + line.durationInFrames) / 30 - 0.1);
  const before = rms(0.5, tl.moves[0].from / 30 + 0.4);
  assert.ok(during < before, 'music dips under the dialogue');
});

test('chorus lines, fixed-length moves, and riding the worried snowball into a drift', async () => {
  const { motionTracks } = await import('../src/render/motion-cache');
  const { CHORUS_VOLUME } = await import('../src/timeline/build');
  const s = Script.parse({
    title: 'phase6',
    scenes: [{
      background: 'forest',
      cast: [{ character: 'elsa', x: 0.4 }, { character: 'anna', x: 0.25 }, { character: 'olof', x: 0.51 }],
      beats: [
        { type: 'line', character: 'anna', text: 'Wiii!', chorus: ['elsa', 'olof'] },
        { type: 'move', character: 'anna', to: 0.3, seconds: 2 },
        { type: 'magic', character: 'elsa', spell: 'wobble', id: 'boll', toward: 'right', to: 1.1, seconds: 5, wait: false },
        { type: 'pause', seconds: 1.75 },
        { type: 'move', character: 'olof', to: 1.1, on: 'boll', gait: 'run', seconds: 3.25 },
        { type: 'pause', seconds: 1 },
      ],
    }],
  });
  const lens: Record<string, number> = { anna: 1, elsa: 1.4, olof: 1.2 };
  const tl = buildTimeline(s, (_si, _bi, who) => ({ ...fakeAudio('Wiii!'), durationSec: lens[who] }));
  // one voice per singer, turned down, and everyone's mouth moves
  const chorus = tl.audio.filter((a) => a.text === 'Wiii!');
  assert.deepEqual(chorus.map((a) => a.character).sort(), ['anna', 'elsa', 'olof']);
  assert.ok(chorus.every((a) => a.volume === CHORUS_VOLUME && a.from === chorus[0].from));
  assert.equal(new Set(tl.speech.map((x) => x.character)).size, 3);
  // the next beat waits for the longest voice
  const mv = tl.moves.find((m) => m.character === 'anna')!;
  assert.ok(mv.from >= chorus[0].from + Math.ceil(1.4 * tl.fps));
  assert.equal(mv.durationInFrames, 2 * tl.fps);
  // Olof rides on top of the ball while it rolls, then sinks into the snowdrift where it stopped
  const fx = tl.fx.find((f) => f.kind === 'wobble')!;
  const tr = motionTracks(tl).get('olof')!;
  const rolling = fx.from + Math.round(fx.durationInFrames * 0.75);
  assert.ok(tr.yOff[rolling] < -150, `expected Olof on top of the snowball, got ${tr.yOff[rolling]}`);
  assert.ok(tr.x[rolling] > 0.55 && tr.x[rolling] < 1.1);
  const after = fx.from + fx.durationInFrames + Math.round(0.6 * tl.fps);
  assert.ok(tr.yOff[after] > 50, `expected Olof sunk into the drift, got ${tr.yOff[after]}`);
  assert.ok(Math.abs(tr.x[after] - 1.1) < 1e-3);
  assertWellFormed(renderFrame(tl, after), 'drift');
});

test('a sleeping character keeps their eyes shut (no blinking) and does not turn to speakers', async () => {
  const { characterFrame } = await import('../src/render/frame');
  const { motionTracks } = await import('../src/render/motion-cache');
  const s = Script.parse({
    title: 'sleep',
    scenes: [{
      background: 'snowy-hill',
      cast: [{ character: 'olof', x: 0.6, expression: 'sover' }, { character: 'anna', x: 0.3 }],
      beats: [
        { type: 'line', character: 'anna', text: 'Ska vi väcka honom?' },
        { type: 'pause', seconds: 4 },
        { type: 'expression', character: 'olof', expression: 'glad' },
        { type: 'pause', seconds: 4 },
      ],
    }],
  });
  const tl = buildTimeline(s, () => fakeAudio('Ska vi väcka honom?'));
  const wake = tl.expressions.find((e) => e.character === 'olof' && e.expression === 'glad')!.from;
  const olof = CHARACTERS.olof;
  for (let f = 0; f < wake; f++) {
    const { state } = characterFrame(tl, olof, f);
    assert.equal(state.eyeShape, 'closed', `frame ${f}`);
    assert.ok(!state.blink, `blinked while asleep at frame ${f}`);
  }
  assert.ok(Math.max(...motionTracks(tl).get('olof')!.turn.slice(0, wake).map(Math.abs)) < 1e-6);
  // awake again: blinks come back
  let blinks = 0;
  for (let f = wake + 30; f < tl.durationInFrames; f++) if (characterFrame(tl, olof, f).state.blink) blinks++;
  assert.ok(blinks > 0);
});

test('depth: further in is smaller and drawn behind; a bed carries whoever lies in it, under its duvet', async () => {
  const { motionTracks } = await import('../src/render/motion-cache');
  const s = Script.parse({
    title: 'depth',
    scenes: [
      {
        background: 'systrarnas-rum',
        cast: [
          { character: 'olof', x: 0.5 },
          { character: 'elsa', x: 0.55, depth: 0.8 },
          { character: 'anna', x: 0.975, depth: 1, on: 'annas-sang', expression: 'sover' },
        ],
        beats: [
          { type: 'action', character: 'anna', action: 'lieDown', toward: 'left', hold: true, wait: false },
          { type: 'move', character: 'olof', to: { character: 'elsa', side: 'left' } },
          { type: 'pause', seconds: 1 },
        ],
      },
    ],
  });
  const tl = buildTimeline(s, () => fakeAudio('x'));
  const [mv] = tl.moves;
  assert.equal(mv.z1, 0.8); // walking up to someone goes to their depth
  const tr = motionTracks(tl);
  const end = tl.durationInFrames - 1;
  assert.ok(Math.abs(tr.get('olof')!.z[end] - 0.8) < 1e-3);
  assert.ok(tr.get('anna')!.yOff[end] < -100); // up on the mattress
  const svg = renderFrame(tl, end);
  assertWellFormed(svg, 'depth frame');
  // Anna (furthest in, cast last) is drawn first, then the duvet over her, then the others
  const at = (id: string) => svg.indexOf(`id="c${s.scenes[0].cast.findIndex((c) => c.character === id)}-`);
  assert.ok(at('anna') >= 0 && at('anna') < at('elsa') && at('anna') < at('olof'));
  // a surface the place does not have is an error
  assert.throws(() => Script.parse({ ...s, scenes: [{ ...s.scenes[0], cast: [{ character: 'anna', x: 0.5, on: 'soffa' }] }] }));
});

test('a tall place: the camera rises to the top of Backen and rides down with the sled, riders tilted in it', async () => {
  const { motionTracks } = await import('../src/render/motion-cache');
  const { cameraAt } = await import('../src/render/camera');
  const riders = ['anna', 'elsa'] as const;
  const s = Script.parse({
    title: 'backen',
    scenes: [
      {
        background: 'backen',
        cast: [{ character: 'anna', x: 0.5 }, { character: 'elsa', x: 0.43 }],
        beats: [
          { type: 'prop', id: 'pulka', prop: 'new-sled', x: 0.34, layer: 'front' },
          { type: 'prop', id: 'pulka', follow: { character: 'anna', dx: -0.16 }, layer: 'front' },
          ...riders.map((c) => ({ type: 'action' as const, character: c, action: 'sledRide' as const, seconds: 12, wait: false })),
          { type: 'pause', seconds: 1 },
          { type: 'camera', shot: 'follow', on: 'anna' },
          ...riders.map((c) => ({ type: 'move' as const, character: c, to: (c === 'anna' ? 0.5 : 0.43) + 2.3, gait: 'slide' as const, seconds: 5, wait: false })),
          { type: 'pause', seconds: 6 },
        ],
      },
    ],
  });
  const tl = buildTimeline(s, () => fakeAudio('x'));
  const atTop = cameraAt(tl, [], 10, 0);
  const atBottom = cameraAt(tl, [], tl.durationInFrames - 1, 0);
  assert.ok(atTop.cy < -300, `camera up at the top (cy ${atTop.cy})`);
  assert.ok(Math.abs(atBottom.cy - 540) < 30, `camera down at the bottom (cy ${atBottom.cy})`);
  const mid = tl.moves[0].from + Math.round(tl.moves[0].durationInFrames / 2);
  const tr = motionTracks(tl);
  assert.ok(tr.get('elsa')!.tilt[mid] > 10 && tr.get('anna')!.tilt[mid] > 10); // tilted down the slope
  assert.equal(tr.get('elsa')!.tilt[10], 0); // flat on the top
  assertWellFormed(renderFrame(tl, mid), 'backen ride');
});
