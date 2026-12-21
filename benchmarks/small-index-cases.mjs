/**
 * Builds reproducible bilingual tasks with increasing amounts of unrelated text.
 * The destination must be new so existing evidence is never overwritten.
 * @example node benchmarks/small-index-cases.mjs /tmp/doktimoi-sizes
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { tokens } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { taskText } from './corpora/make-task.mjs';

/** Reuses the same source questions and content for each single and multi-question pair. */
async function main(destination) {
  if (!destination) throw new Error('Provide a new destination directory');
  await fs.mkdir(destination);
  const questions = JSON.parse(await fs.readFile(path.join(fixture, 'questions.json'), 'utf8'));
  for (const size of [0, 1100, 2550, 4100]) {
    const body = buildLog(size);
    for (const single of [false, true]) {
      const dir = path.join(destination, (single ? 'one' : 'c') + size);
      await fs.cp(fixture, dir, { recursive: true });
      if (body) await addSource(dir, body);
      const set = single ? { ...questions, questions: questions.questions.slice(0, 1) } : questions;
      if (single) await fs.writeFile(path.join(dir, 'questions.json'), JSON.stringify(set, null, 2));
      await fs.writeFile(path.join(dir, 'task.md'), taskText(set));
    }
  }
}

/** Extends the corpus in complete lines without changing any answer. */
function buildLog(size) {
  let text = '';
  for (let i = 1; tokens(text) < size; i++) {
    const ref = createHash('sha256').update('build-' + i).digest('hex').slice(0, 8);
    text += `Build ${ref} verified on worker ${i} with ${3 + i % 20} packages. No changes were made to the deployment settings.\n`;
  }
  return text;
}

/** Adds the generated source and its checksum to a fixture copy. */
async function addSource(dir, body) {
  const local = 'docs/notes/builds.txt';
  const file = path.join(dir, 'sources.json');
  const manifest = JSON.parse(await fs.readFile(file, 'utf8'));
  manifest.push({ local, sha256: createHash('sha256').update(body).digest('hex') });
  await fs.writeFile(path.join(dir, local), body);
  await fs.writeFile(file, JSON.stringify(manifest, null, 2));
}

const fixture = fileURLToPath(new URL('../tests/fixtures/offline-metric/tiny/', import.meta.url));
await main(process.argv[2]);
