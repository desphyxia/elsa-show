// Builds the children's site (out/site): every map level from design/world, clickable, and every
// place's scenes drawn live in the browser from src/backgrounds. Published to GitHub Pages by
// .github/workflows/pages.yml. The games (tools/site/games) are bundled beside the scenes.
// Run: npm run site (then open out/site/index.html).
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { inOrder, type Episode } from './site/episodes';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'out', 'site');
const W = JSON.parse(fs.readFileSync(path.join(ROOT, 'design/world/world.json'), 'utf8'));
const nm = (s: string) => String(s).replace(/\{(\w+)\}/g, (_, k) => W.names[k] ?? k);

// The map SVGs are drawn by tools/world-maps.cjs; the file names follow its fileOf().
const fileOf = (lv: any) => (lv.floor ? `5${'abcd'[W.floors.findIndex((f: any) => f.id === lv.floor)]}-${lv.floor}` : `${lv.n}-${lv.id}`);
const maps = W.levels.map((lv: any) => {
  const svg = fs.readFileSync(path.join(ROOT, 'design/world/maps', `${fileOf(lv)}.svg`), 'utf8')
    .replace(/<style>@import url\('[^']*'\);/, '<style>');
  return `<div class="map" data-level="${lv.id}" hidden>${svg}</div>`;
}).join('\n');

const data = {
  names: W.names,
  floors: W.floors.map((f: any) => ({ id: f.id, title: nm(f.name) })),
  levels: W.levels.map((l: any) => ({ id: l.id, parent: l.parent, floor: l.floor ?? null, title: nm(l.name) })),
  places: W.places.map((p: any) => ({ id: p.id, level: p.level, title: nm(p.name), bg: p.bg ?? null, zoom: p.zoom ?? null, x: p.x, y: p.y })),
};

// The episodes, shown in Sagorummet (tools/publish-episode.ts). Their videos are not in git: the site plays them from
// Cloudflare R2 (the link in episodes/<id>.json). One not uploaded yet is shown only in a local build that has its
// web copy in out/web/.
const EPISODES = path.join(ROOT, 'episodes');
const WEB = path.join(ROOT, 'out', 'web');
const listed: Episode[] = inOrder(fs.existsSync(EPISODES) ? fs.readdirSync(EPISODES).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(EPISODES, f), 'utf8'))) : []);
const local = (e: Episode) => !e.video && fs.existsSync(path.join(WEB, `${e.id}.mp4`));
const episodes = listed.filter((e) => e.video || local(e));
for (const e of listed) if (!episodes.includes(e)) console.warn(`  (${e.id} är inte uppladdat och visas inte)`);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const [entry, globalName, out] of [['scenes.ts', 'SCENES', 'scenes.js'], ['games/index.ts', 'GAMES', 'games.js']]) {
  await build({
    entryPoints: [path.join(ROOT, 'tools/site', entry)],
    bundle: true, minify: true, format: 'iife', globalName, target: 'es2020',
    outfile: path.join(OUT, out), logLevel: 'warning',
  });
}
const page = fs.readFileSync(path.join(ROOT, 'tools/site/index.template.html'), 'utf8')
  .replace('/*DATA*/', () => `const WORLD = ${JSON.stringify(data)};\nconst EPISODES = ${JSON.stringify(episodes)};`)
  .replace('<!--MAPS-->', () => maps);
fs.writeFileSync(path.join(OUT, 'index.html'), page);
fs.copyFileSync(path.join(ROOT, 'tools/site/icon.svg'), path.join(OUT, 'icon.svg'));
// the narrator's recordings of everything the games say (tools/site-voice.ts)
const VOICE = path.join(ROOT, 'assets/site-voice');
fs.mkdirSync(path.join(OUT, 'voice'), { recursive: true });
for (const f of fs.readdirSync(VOICE)) if (f.endsWith('.mp3')) fs.copyFileSync(path.join(VOICE, f), path.join(OUT, 'voice', f));
// each episode: its poster and its subtitles (and, in a local build, a video not uploaded yet)
fs.mkdirSync(path.join(OUT, 'episodes'), { recursive: true });
for (const e of episodes) {
  if (local(e)) fs.copyFileSync(path.join(WEB, `${e.id}.mp4`), path.join(OUT, 'episodes', `${e.id}.mp4`), fs.constants.COPYFILE_FICLONE);
  for (const ext of e.subtitles ? ['jpg', 'vtt'] : ['jpg']) fs.copyFileSync(path.join(EPISODES, `${e.id}.${ext}`), path.join(OUT, 'episodes', `${e.id}.${ext}`));
}
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
const kb = (f: string) => `${(fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0)} KB`;
console.log(`wrote out/site: index.html ${kb('index.html')}, scenes.js ${kb('scenes.js')}, games.js ${kb('games.js')}, ${episodes.length} episodes`);
