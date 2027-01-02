/** Packs the product's libraries in plain JavaScript into one file each, in work/packed/. Needs esbuild: `npm install --prefix work/esbuild esbuild@0.25`. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PRODUCT, workIn } from './paths.mjs';
workIn('packed');
const libraries = {
  csv: "{ parse } from 'csv-parse/sync'",
  gfm: "{ default } from 'turndown-plugin-gfm'",
  ignore: "{ default } from 'ignore'",
  jszip: "{ default } from 'jszip'",
  lock: "{ default } from 'proper-lockfile'",
  mammoth: "{ default } from 'mammoth'",
  markdown: "{ fromMarkdown } from 'mdast-util-from-markdown'",
  turndown: "{ default } from 'turndown'",
  xlsx: "{ read, utils, CFB } from 'xlsx'",
  xmldom: "{ DOMParser } from '@xmldom/xmldom'",
  yaml: "{ parse, parseAllDocuments, LineCounter, isMap, isSeq, isScalar } from 'yaml'",
};
// The libraries in CommonJS call require() for Node's own modules.
const banner = "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);";
// An entry that ends in .mjs gets CommonJS packages as Node gives them.
const esbuild = path.resolve('../esbuild/node_modules/esbuild/bin/esbuild');
for (const [name, exported] of Object.entries(libraries)) {
  execFileSync(
    esbuild,
    [
      '--bundle',
      '--minify',
      '--platform=node',
      '--format=esm',
      '--sourcefile=entry.mjs',
      `--banner:js=${banner}`,
      `--outfile=${name}.mjs`,
      '--log-level=warning',
    ],
    { input: `export ${exported};`, env: { ...process.env, NODE_PATH: path.join(PRODUCT, 'node_modules') } },
  );
  console.log(name.padEnd(10), fs.statSync(`${name}.mjs`).size);
}
