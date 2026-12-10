import { readFileSync } from 'node:fs';
const lines = readFileSync('spyfall/index.html', 'utf8').split(/\r?\n/);
const block = lines.slice(439, 541).join('\n');
const cats = new Function(block.replace('const CATEGORIES = ', 'return ') + ';')();
let total = 0, bad = 0;
for (const [id, c] of Object.entries(cats)) {
  total += c.items.length;
  const dupes = [...new Set(c.items.filter((x, i) => c.items.indexOf(x) !== i))];
  const ok = c.items.length === 50 && dupes.length === 0;
  if (!ok) bad++;
  console.log(`${ok ? 'OK  ' : 'BAD '} ${id.padEnd(10)} ${String(c.items.length).padStart(2)} ${c.name}${dupes.length ? ' dupes: ' + dupes.join(', ') : ''}`);
}
console.log('total', total, 'categories', Object.keys(cats).length, 'problems', bad);
