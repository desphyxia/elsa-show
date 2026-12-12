---
name: publish-episode
description: Put a rendered episode of the show on the children's site (Sagorummet), where it plays on the phone and goes to the TV with AirPlay. Use when the user asks to publish, upload or add an episode to the site or the app, or to replace one already there.
---

# Publish an episode to the site

The site's episodes play in Sagorummet. Each one is a web copy of the render in Cloudflare R2, plus a small entry, a poster
and subtitles committed in `episodes/`. One file set per episode, so sessions publishing different episodes never conflict.
Videos never go into git, and cloud sessions may not write GitHub releases: R2 is the only place for them.

## 1. Have the publishing tools

They live on the repository's default branch. If `tools/publish-episode.ts` or `tools/r2.ts` is missing, or
`tools/site/hosting.json` has no `r2` block, bring the default branch in first:

```bash
DEFAULT=$(gh api repos/desphyxia/elsa-show --jq .default_branch)
git fetch origin "$DEFAULT" && git merge --no-edit FETCH_HEAD
```

## 2. Check what will be published

- The render: `out/<id>.mp4` (e.g. `out/ep04.mp4`). Make sure it is the render of the script as it is now (render
  again with `npm run episode -- scripts/<id>.json` if the script changed since). A file from elsewhere: `--video <path>`.
- The timeline beside it, `out/<id>.timeline.json`, gives the subtitles (the Text button). Without it the episode is
  published without subtitles; say so to the user.
- The credentials: `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_R2_TOKEN` must be set (check with `env | grep -o '^CLOUDFLARE_[A-Z_]*'`,
  never print their values). They are saved on the cloud environment; a session started before they were added does
  not have them until it restarts: tell the user, don't look for workarounds.
- The bucket and the folder in it are set in `tools/site/hosting.json` (`r2.bucket`, `r2.folder`). The public address
  is asked of Cloudflare at upload, never written by hand.

## 3. Publish

```bash
npm run publish-episode -- <id> --upload
```

This makes the web copy (`out/web/<id>.mp4`, H.264 + AAC, faststart: about 1 minute per episode), the poster
`episodes/<id>.jpg`, the subtitles `episodes/<id>.vtt`, uploads the video to R2 under a name with its content hash, writes
the link into `episodes/<id>.json`, and removes the previous version from R2. Run it again to replace an episode.
If the upload fails with an authentication error, report it to the user (the token needs *Workers R2 Storage: Edit*);
the web copy is kept, and `--upload-only` retries just the upload.

Check the link it prints answers: `curl -sI <link> | head -3` should show `200` and `video/mp4`.

## 4. Commit and put it on the site

```bash
git add episodes/<id>.*
git commit -m "Episode <n> on the site: <title>"
git push -u origin <this session's branch>
```

The site rebuilds when `episodes/` changes on the default branch (`.github/workflows/pages.yml`). The user merges each
finished step by a pull request into the default branch; offer that in one line ("Öppna PR och merga?"), and do it only
when they say yes. After the merge, the episode is on the site once its build has finished: on Cloudflare (Workers
Builds, `wrangler.jsonc`; each pushed branch also gets a preview address) and, while it still runs, on GitHub Pages at
https://desphyxia.github.io/elsa-show/#floor-over/sagorummet/film (Pages run: `gh api "repos/desphyxia/elsa-show/actions/runs?per_page=1" --jq '.workflow_runs[0] | .status, .conclusion'`).

If two sessions published the same episode, `episodes/<id>.json` conflicts on merge: keep the newer entry (the later
`published`, whose `key` is the one now in R2).
