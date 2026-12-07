// Style check for props (style guide §11), used for hand-drawn and generated props alike.
// Pure (no fs), so tests and tools can share it.

/** Colours allowed in props: the show's palette (style guide §9) plus the prop wood/green tones. */
export const PROP_PALETTE = new Set(
  [
    // outline, white, snow and ice
    '#2B2D5C', '#FFFFFF', '#DCEBF7', '#CFEFFC', '#BFE6F7', '#9BD9F7', '#5FA8D6', '#B9D3EA', '#C9DCEB',
    // folk accents
    '#D9577A', '#F2C14E', '#3FB0A8', '#C8453C', '#FFF4E0', '#FF9FB3', '#D9405A',
    // character colours props can share
    '#F28C38', '#D86E22', '#8B5E3C', '#7A5236', '#5A3E2B', '#6E8B5E', '#5C8C9A', '#EADBBE', '#D0614F', '#8E3F37', '#F6C945', '#EE9B3A',
    '#A0704A', '#F1E2C4', '#E3CFA6', '#6B4A8E', '#96D4F4', '#8A5A3B', '#FFE5D6',
    // prop wood, bark, cones and greens
    '#C99A6B', '#9C7148', '#B5845A', '#A8774F', '#6E5A50', '#5E9B5A', '#9ED6B6', '#86C7A3',
    // the night sky in the telescope views (the places' night palette), and lamplit snow
    '#1E2A5C', '#5C6E95',
  ].map((c) => c.toUpperCase())
);

const ALLOWED_TAGS = new Set(['g', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'line', 'defs', 'lineargradient', 'radialgradient', 'stop']);

export interface LintIssue {
  rule: string;
  message: string;
}

export function lintPropSvg(svg: string): LintIssue[] {
  const issues: LintIssue[] = [];
  for (const m of svg.matchAll(/<\/?([a-zA-Z][\w:-]*)/g)) {
    const tag = m[1].toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) issues.push({ rule: 'elements', message: `<${m[1]}> is not allowed (only simple shapes).` });
  }
  if (/href\s*=|url\(\s*['"]?https?:|on\w+\s*=/.test(svg)) issues.push({ rule: 'safety', message: 'No links, external references or event handlers.' });
  const colors = [...svg.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toUpperCase());
  for (const c of new Set(colors)) if (!PROP_PALETTE.has(c)) issues.push({ rule: 'palette', message: `${c} is not in the show's palette.` });
  if (/#[0-9a-fA-F]{3}\b(?![0-9a-fA-F])/.test(svg)) issues.push({ rule: 'palette', message: 'Use 6-digit hex colours from the palette.' });
  if (/(fill|stroke)="(black|red|green|blue|yellow|#000000)"/i.test(svg)) issues.push({ rule: 'palette', message: 'Named or black colours are not allowed (outline is #2B2D5C).' });
  if (!/stroke="#2B2D5C"/i.test(svg)) issues.push({ rule: 'outline', message: 'Props need the navy outline: stroke="#2B2D5C".' });
  for (const m of svg.matchAll(/stroke="#2B2D5C"[^>]*?stroke-width="([\d.]+)"/gi)) {
    const w = +m[1];
    if (w < 2.5 || w > 14) issues.push({ rule: 'outline', message: `Outline width ${w} is outside 2.5–14 (main outlines are 5).` });
  }
  const nums = [...svg.replace(/#[0-9a-fA-F]{3,8}\b/g, '').matchAll(/-?\d+(\.\d+)?/g)].map((m) => Math.abs(+m[0]));
  if (nums.some((v) => v > 600)) issues.push({ rule: 'size', message: 'Coordinates over 600: draw props around (0,0), resting on y = 0, at character scale.' });
  if (/opacity="0\.0\d*"|animate/i.test(svg)) issues.push({ rule: 'calm', message: 'No animation or invisible tricks inside props (motion comes from the timeline).' });
  return issues;
}
