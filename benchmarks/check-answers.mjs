#!/usr/bin/env node
// Mechanical citation/structure checks complement, but cannot replace, claim review.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { joinInlineRanges, normalize } from './citation-text.mjs';

const corpus = fileURLToPath(new URL('../examples/kubernetes/docs/', import.meta.url));
const queries = JSON.parse(await fs.readFile(new URL('validation-queries.json', import.meta.url), 'utf8'));
const directories = process.argv.slice(2);
assert.ok(directories.length, 'Provide result directories containing *.answer.md');
const reports = [];
for (const directory of directories) {
  for (const file of (await fs.readdir(directory)).filter(name => name.endsWith('.answer.md')).sort()) {
    try {
      reports.push(await check(directory, file));
    } catch (error) {
      reports.push({ file: path.join(directory, file), error: error.message });
      console.error(`${file}: ${error.message}`);
      process.exitCode = 1;
    }
  }
}
console.log(JSON.stringify({
  method: 'Whitespace word count and cited source ranges. Missing phrases or qualifier ranges need manual review. A match does not establish claim support.',
  answers: reports,
}, null, 2));

/** Checks the memo structure and resolves each range before looking for supporting source text. */
async function check(directory, file) {
  const original = await fs.readFile(path.join(directory, file), 'utf8');
  const text = joinInlineRanges(original);
  const sections = [...text.matchAll(/^\s*(?:#{1,3}\s*|\*\*)?(\d+)\.\s/gm)].map(match => Number(match[1]));
  const citations = [], abbreviated = [];
  const sources = new Map();
  /** Reuses the original lines for range validation and evidence review. */
  const sourceLines = async source => {
    if (sources.has(source)) return sources.get(source).length;
    const resolved = path.resolve(corpus, source);
    assert.ok(resolved.startsWith(corpus), 'Citation must stay inside corpus');
    const lines = (await fs.readFile(resolved, 'utf8')).split('\n');
    sources.set(source, lines);
    return lines.length;
  };
  /** Checks that every range of a citation exists in its corpus source and records it. */
  const record = async (list, source, ranges, quoted) => {
    const lines = await sourceLines(source);
    for (const range of ranges.split(/,\s*/)) {
      const [first, last = first] = range.replace(/^L/, '').split(/[-–]L?/).map(Number);
      assert.ok(first >= 1 && last >= first && last <= lines, `${file}: invalid range ${quoted}`);
      list.push({ source, first, last });
    }
  };
  for (const match of text.matchAll(/((?:concepts|tasks|reference|tutorials|setup)\/[\w./-]+\.md)(?::|#L|[`)]?,\s+(?:lines?\s+|L))(\d+(?:[-–](?:L)?\d+)?(?:,\s*L?\d+(?:[-–](?:L)?\d+)?)*)/g)) {
    await record(citations, match[1], match[2], match[0]);
  }
  const definitions = new Map([...text.matchAll(/^\[([^\]]+)\]:\s+(?:.*?\/docs\/|docs\/)?((?:concepts|tasks|reference|tutorials|setup)\/[^\s#]+\.md)\s*$/gm)]
    .map(match => [match[1].toLowerCase(), match[2]]));
  // Codex file links can point to a single line while their label cites a longer range.
  for (const match of text.matchAll(/\[[^\]\n]*?(?::|,\s*lines?\s+)(\d+[-–]\d+(?:,\s*\d+(?:[-–]\d+)?)*)\]\((?:[^)\n]*\/docs\/|docs\/)?((?:concepts|tasks|reference|tutorials|setup)\/[\w./-]+\.md)(?::\d+|#L\d+(?:-L\d+)?)?\)/g)) {
    await record(citations, match[2], match[1], match[0]);
  }
  for (const match of text.matchAll(/\[[^\]\n]*?:(\d+(?:[-–]\d+)?(?:,\s*\d+(?:[-–]\d+)?)*)\]\[([^\]]+)\]/g)) {
    const source = definitions.get(match[2].toLowerCase());
    assert.ok(source, `Missing citation definition: ${match[2]}`);
    await record(citations, source, match[1], match[0]);
  }
  // Abbreviated references name only a file (`deployment.md:12-20`) or only lines (`:12-20`). A file
  // name resolves to the latest full corpus path with that name; bare lines, which are ambiguous,
  // to the latest file mentioned before them in which every range exists.
  const mentioned = [];
  const RANGES = '(\\d+(?:[-–]\\d+)?(?:,\\s*:?\\d+(?:[-–]\\d+)?)*)';
  const fits = async (source, ranges) => {
    const lines = await sourceLines(source);
    return ranges.split(/,\s*/).every(range => Math.max(...range.split(/[-–]/).map(Number)) <= lines);
  };
  for (const match of text.matchAll(new RegExp(`((?:concepts|tasks|reference)\\/[\\w./-]+\\.md)|(?<![\\w/.-])([\\w.-]+\\.md):${RANGES}|[\`(]:${RANGES}`, 'g'))) {
    if (match[1]) { mentioned.push(match[1]); continue; }
    const ranges = (match[3] ?? match[4]).replace(/:/g, '');
    let source = match[2] && mentioned.findLast(name => path.posix.basename(name) === match[2]);
    if (!match[2]) {
      for (const name of [...new Set(mentioned)].reverse()) if (!source && await fits(name, ranges)) source = name;
      source ??= mentioned.at(-1);
    }
    if (!source) continue;
    await record(abbreviated, source, ranges, match[0]);
    mentioned.push(source);
  }
  const words = original.trim().split(/\s+/).length;
  const complete = Array.from({ length: 10 }, (_, i) => i + 1).every(number => sections.includes(number));
  assert.ok(complete && citations.length + abbreviated.length >= 10, `${file}: missing numbered sections or source ranges`);
  return { file: path.join(directory, file), words, tenSections: complete,
    withinWordTarget: words >= 900 && words <= 1400, checkedCitationRanges: citations.length,
    abbreviatedCitationRanges: abbreviated.length, allRangesValid: true,
    ...reviewCitations([...citations, ...abbreviated], sources) };
}

/** Flags reference phrases and qualifier passages that need inspection for alternative support. */
function reviewCitations(ranges, sources) {
  const passages = ranges.map(range => ({
    ...range, text: normalize(sources.get(range.source).slice(range.first - 1, range.last).join(' ')),
  }));
  const missing = queries.filter(({ source, requiredLine, phrase }) => !passages.some(item =>
    source === item.source && (!requiredLine || item.first <= requiredLine && requiredLine <= item.last) &&
    item.text.includes(normalize(phrase)))).map(entry => entry.id);
  const qualifiers = {
    statefulSetGate: [['concepts/workloads/controllers/statefulset.md', 393, 394]],
    etcdDefaultUnencrypted: [['concepts/configuration/secret.md', 36, 37], ['tasks/administer-cluster/encrypt-data.md', 61, 66]],
    hpaNotReadyZero: [['tasks/run-application/horizontal-pod-autoscale.md', 189, 190]],
    countdownLine1008: [['reference/kubernetes-api/workload-resources/pod-v1.md', 1008, 1008]],
    cniEnforcement: [['concepts/services-networking/network-policies.md', 47, 49],
      ['concepts/services-networking/network-policies.md', 16, 16], ['concepts/security/multi-tenancy.md', 232, 233]],
    createPodSecretAccess: [['concepts/configuration/secret.md', 38, 39], ['concepts/security/rbac-good-practices.md', 102, 105]],
  };
  const qualifierReferencesForReview = Object.entries(qualifiers).filter(([, alternatives]) =>
    !alternatives.some(([source, first, last]) => ranges.some(item =>
      item.source === source && item.first <= first && item.last >= last))).map(([name]) => name);
  return { citedPhrases: { found: queries.length - missing.length, total: queries.length, missing }, qualifierReferencesForReview };
}
