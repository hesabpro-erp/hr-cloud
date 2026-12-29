// Coverage check for every Arabic string literal in the app source:
// each one is pushed through the real translator and any that still comes out
// with Arabic letters is reported, because that is what an English reader sees.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { translateText } from './src/i18n.js';

const AR = /[\u0600-\u06FF]/;
const files = [];
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.js') && !/dict-|i18n\.js$/.test(e.name)) files.push(p);
  }
};
walk('./src');
files.push('./server.js');

const seen = new Map();
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  const found = [];
  for (const m of src.matchAll(/'([^'\\\n]*)'|"([^"\\\n]*)"|`([^`\\\n]*)`/g)) {
    const lit = m[1] ?? m[2] ?? m[3] ?? '';
    if (lit && AR.test(lit)) found.push(lit.trim());
  }
  for (const raw of found) {
    const out = translateText(raw);
    if (AR.test(out)) seen.set(raw, { file: f, out });
  }
}
console.log(`files scanned: ${files.length}`);
console.log(`arabic literals that stay arabic in English mode: ${seen.size}`);
for (const [raw, { file, out }] of [...seen]) console.log(`  ${file}: ${raw}  ->  ${out}`);
