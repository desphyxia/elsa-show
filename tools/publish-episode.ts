// Put a finished episode on the children's site, where it plays in Sagorummet (and can be sent to the TV with AirPlay).
//
//   npx tsx tools/publish-episode.ts ep04            # out/ep04.mp4 + out/ep04.timeline.json -> out/web/ep04.mp4,
//                                                    # episodes/ep04.json (its entry), ep04.jpg (poster), ep04.vtt (text)
//   npx tsx tools/publish-episode.ts ep04 --upload   # and upload out/web/ep04.mp4 to the release "avsnitt"
//   npx tsx tools/publish-episode.ts ep04 --upload-only   # just upload the web video made before
//   npx tsx tools/publish-episode.ts ep04 --video ~/Downloads/ep04.mp4 --upload   # a render from elsewhere
//
// Without the timeline beside the video (ep04.timeline.json) the episode gets no subtitles, and the title comes
// from scripts/ep04.json.
//
// The web video is H.264 (High) + AAC stereo with the index at the front (+faststart), so a phone starts playing at
// once, seeks without downloading everything, and an Apple TV plays it straight from the site over AirPlay.
// The videos are too big for git: they live as assets of the GitHub release "avsnitt", and the Pages workflow
// (.github/workflows/pages.yml) downloads them into the site. The entry, the poster and the subtitles are committed:
// commit episodes/<id>.* and merge into the default branch afterwards; that rebuilds the site.
// The whole routine, for any session: .claude/skills/publish-episode/SKILL.md.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { Timeline } from '../src/timeline/build';
import { numberOf, shelfTitle, subtitles, type Episode } from './site/episodes';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith('--'));
const flag = (f: string) => args.includes(f);
const opt = (f: string) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
if (!id || !/^[a-z0-9-]+$/.test(id)) {
  console.error('usage: npx tsx tools/publish-episode.ts <episode, e.g. ep04> [--video out/ep04.mp4] [--upload | --upload-only]');
  process.exit(1);
}
const RELEASE = 'avsnitt';
const EPISODES = path.join(ROOT, 'episodes');
const WEB = path.join(ROOT, 'out', 'web');
const web = path.join(WEB, `${id}.mp4`);

const ffmpeg = (a: string[]) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-y', ...a], { stdio: ['ignore', 'inherit', 'inherit'] });
  if (r.status !== 0) throw new Error(`ffmpeg stopped (${r.status})`);
};
const probeSeconds = (f: string) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).trim());

if (!flag('--upload-only')) {
  const video = path.resolve(opt('--video') ?? path.join(ROOT, 'out', `${id}.mp4`));
  const tlFile = video.replace(/\.mp4$/, '.timeline.json');
  if (!fs.existsSync(video)) {
    console.error(`Hittar inte ${path.relative(ROOT, video)}: rendera avsnittet först (npm run episode -- scripts/${id}.json).`);
    process.exit(1);
  }
  const tl: Timeline | null = fs.existsSync(tlFile) ? JSON.parse(fs.readFileSync(tlFile, 'utf8')) : null;
  const scriptFile = path.join(ROOT, 'scripts', `${id}.json`);
  const title = tl?.title ?? (fs.existsSync(scriptFile) ? JSON.parse(fs.readFileSync(scriptFile, 'utf8')).title : id);
  if (!tl) console.log(`  (ingen ${path.basename(tlFile)} bredvid videon: avsnittet får ingen text)`);
  fs.mkdirSync(WEB, { recursive: true });
  fs.mkdirSync(EPISODES, { recursive: true });

  console.log(`▶ ${title}: webbvideo`);
  ffmpeg(['-i', video, '-vf', 'scale=-2:min(1080\\,ih)', '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-profile:v', 'high', '-level', '4.1',
    '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-ar', '48000', '-movflags', '+faststart', '-tag:v', 'avc1', web]);

  // the poster: the title card (the second scene, after the intro; about 17 s in, the intro being the same in every episode)
  const card = tl ? (tl.scenes[1] ?? tl.scenes[0]) : null;
  const at = tl && card ? (card.from + card.durationInFrames * 0.6) / tl.fps : 17;
  ffmpeg(['-ss', at.toFixed(2), '-i', video, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '4', path.join(EPISODES, `${id}.jpg`)]);
  const vtt = path.join(EPISODES, `${id}.vtt`);
  if (tl) fs.writeFileSync(vtt, subtitles(tl)); else fs.rmSync(vtt, { force: true });

  const ep: Episode = {
    id,
    n: numberOf(id),
    title: shelfTitle(title),
    seconds: Math.round(probeSeconds(web)),
    bytes: fs.statSync(web).size,
    published: new Date().toISOString().slice(0, 10),
    subtitles: !!tl,
  };
  fs.writeFileSync(path.join(EPISODES, `${id}.json`), JSON.stringify(ep, null, 2) + '\n');
  console.log(`  out/web/${id}.mp4 ${(ep.bytes / 1e6).toFixed(0)} MB, ${Math.round(ep.seconds / 60)} min · episodes/${id}.json · episodes/${id}.jpg${tl ? ` · episodes/${id}.vtt` : ''}`);
}

if (flag('--upload') || flag('--upload-only')) {
  if (!fs.existsSync(web)) {
    console.error(`Hittar inte out/web/${id}.mp4: kör utan --upload-only först.`);
    process.exit(1);
  }
  const gh = (a: string[]) => execFileSync('gh', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const origin = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const repo = /github\.com[/:]([^/]+\/[^/.]+)/.exec(origin)?.[1];
  if (!repo) throw new Error(`Kan inte läsa GitHub-repot ur ${origin}`);
  type Release = { id: number; assets: { id: number; name: string }[] };
  const find = (): Release | null => { try { return JSON.parse(gh(['api', `repos/${repo}/releases/tags/${RELEASE}`])); } catch { return null; } };
  let release = find();
  if (!release) {
    console.log(`  Skapar releasen "${RELEASE}"`);
    try {
      release = JSON.parse(gh(['api', '-X', 'POST', `repos/${repo}/releases`, '-f', `tag_name=${RELEASE}`, '-f', 'name=Avsnitten',
        '-f', 'body=Avsnittens videor för barnsidan (Sagorummet). Laddas upp av tools/publish-episode.ts och hämtas av Pages-bygget.']));
    } catch (e) {
      release = find(); // another session made it at the same moment
      if (!release) throw e;
    }
  }
  release = release!;
  for (const a of release.assets.filter((x) => x.name === `${id}.mp4`)) gh(['api', '-X', 'DELETE', `repos/${repo}/releases/assets/${a.id}`]);
  console.log(`  Laddar upp ${id}.mp4 (${(fs.statSync(web).size / 1e6).toFixed(0)} MB) till releasen "${RELEASE}"`);
  gh(['api', '-X', 'POST', `https://uploads.github.com/repos/${repo}/releases/${release.id}/assets?name=${id}.mp4`,
    '-H', 'Content-Type: video/mp4', '--input', web]);
  console.log(`  Klart. Committa episodes/${id}.* och merga in i standardgrenen, så byggs sidan om med avsnittet.`);
}
