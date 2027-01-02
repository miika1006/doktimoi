/**
 * Where the comparisons find today's product, the test documents and the recognition models. Everything they download
 * or write goes to `work/`, which Git ignores.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const folder = file => path.join(file, '/');
/** The repository. */
export const ROOT = folder(path.resolve(fileURLToPath(import.meta.url), '../../..'));
export const CORPORA = folder(path.join(ROOT, 'benchmarks/corpora'));
/** The skill as it is today, with its packages installed (`npm ci --prefix plugin/skills/doktimoi`). */
export const PRODUCT = folder(path.join(ROOT, 'plugin/skills/doktimoi'));
/** Loads a module of the product or of its packages. */
export const product = file => import(pathToFileURL(path.join(PRODUCT, file)).href);
/** Loads one of the product's packages as CommonJS. */
export const library = createRequire(path.join(PRODUCT, 'scripts/x.mjs'));
/** The recognition models that the product has downloaded. */
export const MODELS = folder(process.env.DOKTIMOI_OCR_CACHE || path.join(os.homedir(), '.cache/doktimoi/ocr'));
/** Makes `work/<area>` and goes there, so that a comparison's relative files stand in it. */
export function workIn(area) {
  const to = fileURLToPath(new URL(`work/${area}/`, import.meta.url));
  fs.mkdirSync(to, { recursive: true });
  process.chdir(to);
}
/** The test documents with one of these endings, sorted. */
export const documents = ending =>
  [CORPORA, path.join(ROOT, 'examples')].flatMap(root =>
    fs
      .readdirSync(root, { recursive: true })
      .filter(file => ending.test(file))
      .map(file => path.join(root, file))
      .filter(file => fs.statSync(file).isFile())
      .sort(),
  );
export const models = () => {
  const named = start =>
    path.join(
      MODELS,
      fs.readdirSync(MODELS).find(file => file.startsWith(start) && file.endsWith('.onnx')),
    );
  const model = named('PP-OCRv6_small_rec');
  return { finder: named('PP-OCRv6_tiny_det'), readers: [{ model, characters: model.replace(/onnx$/, 'yml'), letters: 'åäöšž' }] };
};
