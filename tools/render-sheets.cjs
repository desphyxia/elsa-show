// Render every design/sheets/*.html to a PNG next to it (Playwright Chromium).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const dir = path.resolve(__dirname, '../design/sheets');
  const only = process.argv.slice(2);
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.html'))
    .filter((f) => !only.length || only.includes(path.basename(f, '.html')));
  const browser = await chromium.launch();
  for (const f of files) {
    const page = await browser.newPage({ viewport: { width: 1500, height: 800 }, deviceScaleFactor: 2 });
    await page.goto('file://' + path.join(dir, f));
    await page.waitForLoadState('load');
    const out = path.join(dir, f.replace(/\.html$/, '.png'));
    if (f === 'lineup.html') {
      const el = await page.$('svg');
      await el.screenshot({ path: out });
    } else {
      await page.screenshot({ path: out, fullPage: true });
    }
    console.log('wrote', path.relative(process.cwd(), out));
    await page.close();
  }
  await browser.close();
})();
