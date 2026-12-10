/** Verify every category has exactly 50 unique words. */
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../spyfall/index.html', import.meta.url), 'utf8');
const start = html.indexOf('const CATEGORIES = {');
const end = html.indexOf('const CAT_ORDER = [');
if (start < 0 || end < 0) {
  console.error('could not find the CATEGORIES block');
  process.exit(1);
}
const block = html.slice(start, end).replace('const CATEGORIES = ', 'return ') + ';';
const cats = new Function(block)();

let total = 0, problems = 0;
for (const [id, c] of Object.entries(cats)) {
  const dupes = [...new Set(c.items.filter((x, i) => c.items.indexOf(x) !== i))];
  const ok = c.items.length === 50 && dupes.length === 0;
  if (!ok) problems++;
  total += c.items.length;
  console.log(`${ok ? 'OK  ' : 'BAD '} ${id.padEnd(10)} ${String(c.items.length).padStart(2)} ${c.name}${dupes.length ? '  dupes: ' + dupes.join('، ') : ''}`);
}
console.log(`\n${Object.keys(cats).length} categories, ${total} words, ${problems} problems`);
process.exitCode = problems ? 1 : 0;
