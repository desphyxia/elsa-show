// Render SVG files (or an HTML page) to PNG with the pre-installed Playwright Chromium.
// Usage: node tools/render-svg.cjs <in.svg|in.html> <out.png> [scale=2] [width] [height]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const [input, output, scaleArg, wArg, hArg] = process.argv.slice(2);
  if (!input || !output) {
    console.error('usage: render-svg.cjs <in> <out.png> [scale] [width] [height]');
    process.exit(1);
  }
  const scale = Number(scaleArg || 2);
  const browser = await chromium.launch();
  const abs = path.resolve(input);
  let width = Number(wArg || 0);
  let height = Number(hArg || 0);
  if (abs.endsWith('.svg') && (!width || !height)) {
    const svg = fs.readFileSync(abs, 'utf8');
    const m = svg.match(/viewBox="([\d.\s-]+)"/);
    const vb = m[1].trim().split(/\s+/).map(Number);
    width = width || vb[2];
    height = height || vb[3];
  }
  const page = await browser.newPage({
    viewport: { width: width || 1400, height: height || 900 },
    deviceScaleFactor: scale,
  });
  if (abs.endsWith('.svg')) {
    const svg = fs.readFileSync(abs, 'utf8');
    await page.setContent(
      `<html><body style="margin:0">${svg.replace(/width="\d+" height="\d+"/, `width="${width}" height="${height}"`)}</body></html>`
    );
    await page.screenshot({ path: output, clip: { x: 0, y: 0, width, height } });
  } else {
    await page.goto('file://' + abs);
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: output, fullPage: true });
  }
  await browser.close();
  console.log('wrote', output);
})();
