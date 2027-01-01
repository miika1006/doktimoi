/** The same blocks as today's library on the examples of the CommonMark specification? */
import { product, workIn } from '../paths.mjs';
import fs from 'node:fs';
import { blocks } from './markdown.mjs';
workIn('text');
const { fromMarkdown } = await product('node_modules/mdast-util-from-markdown/index.js');
const s = fs.readFileSync('spec.txt', 'utf8');
const sig = n => `${n.type}${n.depth ?? ''}@${n.position.start.line}-${n.position.end.line}`;
let n = 0,
  ok = 0;
const bad = [];
let sec = '';
for (const m of s.matchAll(/^#{1,6} (.*)$|^`{32} example\n([\s\S]*?)^\.\n([\s\S]*?)^`{32}$/gm)) {
  if (m[1]) {
    sec = m[1];
    continue;
  }
  n++;
  const t = m[2].replaceAll('→', '\t').replace(/\n$/, '');
  const flat = l => l.flatMap(x => (x.type === 'list' ? [sig(x), ...x.children.map(sig)] : [sig(x)])).join(' ');
  let a = flat(fromMarkdown(t).children),
    b;
  try {
    b = flat(blocks(t));
  } catch (e) {
    b = e.message;
  }
  if (a === b) ok++;
  else bad.push(`${n} [${sec}] ${JSON.stringify(t).slice(0, 90)}\n      today ${a}\n      own   ${b}`);
}
console.log(ok, 'of', n, 'CommonMark examples give the same blocks');
console.log(bad.slice(0, 40).join('\n'));
