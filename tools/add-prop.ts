// Add a new prop (for example one drawn from Elsa's idea) to the library, after a style check.
//   npx tsx tools/add-prop.ts <id> "<svensk namn>" <file.svg>
// The SVG is the prop's inner markup (no <svg> wrapper), drawn around (0,0) resting on y = 0,
// at character scale (a carrot is ~65 units long). See docs/prop-generator.md.
import fs from 'node:fs';
import path from 'node:path';
import { PROPS } from '../src/props';
import { lintPropSvg } from '../src/props/lint';

const ROOT = path.resolve(import.meta.dirname, '..');
const [id, name, file] = process.argv.slice(2);
if (!id || !name || !file) throw new Error('usage: npx tsx tools/add-prop.ts <id> "<namn>" <file.svg>');
if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error('id: lowercase letters, digits and dashes');
if (PROPS[id]) throw new Error(`"${id}" already exists`);
const svg = fs.readFileSync(file, 'utf8').replace(/<\?xml[^>]*>|<svg[^>]*>|<\/svg>/g, '').trim();
const issues = lintPropSvg(svg);
if (issues.length) {
  console.error(`Style check failed for ${id}:`);
  for (const i of issues) console.error(`  [${i.rule}] ${i.message}`);
  process.exit(1);
}
const gen = path.join(ROOT, 'src/props/generated.ts');
const cur = fs.readFileSync(gen, 'utf8');
const entry = `  ${JSON.stringify(id)}: { id: ${JSON.stringify(id)}, name: ${JSON.stringify(name)}, svg: ${JSON.stringify(svg)} },\n`;
fs.writeFileSync(gen, cur.replace('// <generated props>', `${entry}  // <generated props>`));
console.log(`Added prop "${id}" (${name}). Use it in a script: { "type": "prop", "id": "...", "prop": "${id}", "x": 0.5 }`);
