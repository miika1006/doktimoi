#!/usr/bin/env node
// Checks that searches, batches, reads and listings print exactly what they printed when the
// fixtures were captured: replays fixed CLI calls (the validation queries, query-syntax edge
// cases, Finnish queries and every doktimoi call in the recorded Claude runs) on fresh copies
// of the pinned corpora, then compares each call's cited references, in order, and a hash of
// its output. Index-layer changes must keep these identical; list deliberate changes in INTENTIONAL.
//
//   node benchmarks/golden-parity.mjs [--corpus k8s|dispatch]... [--capture] [--outputs DIR] [--keep]
//
// The Finnish corpus holds receipt images: its OCR needs the tesseract language data (set
// DOKTIMOI_OCR_LANG_PATH to a folder of <lang>.traineddata.gz where jsDelivr is unreachable).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const repo = fileURLToPath(new URL('..', import.meta.url));
const cli = path.join(repo, 'plugin/skills/doktimoi/scripts/doktimoi.mjs');
const fixtureDir = path.join(repo, 'benchmarks/golden-parity');
const COMMANDS = ['search', 'batch', 'read', 'files', 'status'];
// Outputs up to this size are kept whole in the fixture, so a difference can be shown, not only detected.
const KEEP_TEXT_BYTES = 2500;
// Case id -> why its output changed on purpose; such a case is reported but does not fail the check.
const TOP_WHOLE = 'T11: only the first three ranked chunks are filled up whole; lower chunks show their matching units, so the budget left goes to other passages or stays unused';
const DASH_IS_TEXT = 'A leading dash is punctuation: the word is searched, as a command-line flag needs, instead of excluding the passages that hold it';
export const INTENTIONAL = {
  'edge-limit-20': 'Source paths are indexed: the concepts/containers/ folder name now holds the term container, which changes its document frequency, so two equally sized passages swap places (secret.md before pod-lifecycle.md); the same passages and bytes print',
  'edge-hyphen-tool': 'Injection guard: a Kubernetes page has the line "[ ... lines removed for clarity ...]", which looks like a Doktimoi note, so it now prints with a leading backslash',
  'fi-v1': 'T4: the term signals of Q3 and Q4 take output budget, so the capped ledger passage of Q1 ends a few lines earlier',
  'fi-search-1': 'T7: no passage has every term as typed; the partial-term fallback also ranks chunks by inflected forms of the terms (erään: erä). T7b: those inflected-only hits weigh less than the as-typed hit (Harmaahaikara) and drop, so only the ledger shows',
  'fi-brief-1': 'T7: as fi-search-1. T7b: identical to the fixture again, since the inflected-only hits (erä) weigh less than the as-typed hit (Harmaahaikara)',
  'fi-search-3': 'T7: the partial-term fallback found nothing as typed; inflected forms (märälle, erälle, luovutusluvan) now find the circulars, K-09 holding the answer',
  'fi-brief-3': 'T7: as fi-search-3',
  'fi-search-4': 'T7: the partial-term fallback also ranks inflected forms (marraskuun, lähetyksestä) and now shows liitteet/S-10.xlsx, the source of the answer',
  'fi-brief-4': 'T7: as fi-search-4',
  'edge-digits-hyphen': 'T10: the identifier 152511-080 is one term: on Kubernetes, where it is absent, no passage with only 080 shows and the signal names it absent',
  'edge-dots': 'T10: a.b.c and kubectl.kubernetes.io are one term each in the partial-term fallback, so passages with a.b.c rank instead of any passage with kubectl or kubernetes. T11: only the first three ranked chunks are filled up whole; lower chunks show their matching units, so the budget left goes to other passages or stays unused',
  'edge-slash': 'T10: apps/v1 and batch/v1 are one term each, so the fallback ranks passages with apps/v1 instead of any v1; the signal names batch/v1 absent',
  'edge-email': 'T10: googlegroups.com is one term in the fallback and the signals, which reorders the passages that hold only kubernetes or security',
  'edge-version': 'T10: 1.29 and v1.30 are one term each in the fallback, so passages with v1.30 or 1.29 rank instead of passages with any v1 or 29. T11: only the first three ranked chunks are filled up whole; lower chunks show their matching units, so the budget left goes to other passages or stays unused',
  'edge-apostrophe': TOP_WHOLE,
  'edge-budget-cap': TOP_WHOLE,
  'edge-caret': TOP_WHOLE,
  'edge-colon': TOP_WHOLE,
  'edge-contraction': TOP_WHOLE,
  'edge-diacritics': TOP_WHOLE,
  'edge-exclude': TOP_WHOLE,
  'edge-hyphen': TOP_WHOLE,
  'edge-near-call': TOP_WHOLE,
  'edge-next': TOP_WHOLE,
  'edge-or-word': TOP_WHOLE,
  'edge-parens': TOP_WHOLE,
  'edge-path': TOP_WHOLE,
  'edge-plus': TOP_WHOLE,
  'edge-only-negative': DASH_IS_TEXT,
  'edge-quote-negation': `${DASH_IS_TEXT}. ${TOP_WHOLE}`,
  'edge-quoted-term': TOP_WHOLE,
  'edge-scope': TOP_WHOLE,
  'edge-star': TOP_WHOLE,
  'edge-two-phrasings': TOP_WHOLE,
  'val-batch-3': TOP_WHOLE,
  'val-refined-secret-pod-access': TOP_WHOLE,
  'val-search-network-additive': TOP_WHOLE,
  'val-search-network-plugin': TOP_WHOLE,
  'val-v1-grouped': TOP_WHOLE,
  'val-v1-network-additive': TOP_WHOLE,
  'val-v1-network-plugin': TOP_WHOLE,
  'val-wide-cpu-limit': TOP_WHOLE,
  'val-wide-network-additive': TOP_WHOLE,
  'val-wide-network-plugin': TOP_WHOLE,
  'val-wide-rollout-limit': TOP_WHOLE,
  'val-wide-secret-pod-access': TOP_WHOLE,
  'fi-read-txt': 'T12: a read of one reference gets the per-call cap by default, as a read of several does, so lines 1-30 show whole instead of ending at line 22 with a continuation',
};

/** The validation queries of benchmarks/validate-retrieval.mjs. */
const validation = JSON.parse(await fs.readFile(path.join(repo, 'benchmarks/validation-queries.json'), 'utf8'));

// Each of these is a plain batch request, which the recorded search no longer answers.
for (const id of ['val-v1-grouped', 'fi-v1', ...validation.map(entry => `val-v1-${entry.id}`)]) {
  INTENTIONAL[id] = 'Simple core, step 2 (docs/simple-core-plan.md): plain batch questions are answered from short passages';
}

/**
 * Queries that probe lexical query building: quotes, hyphens, apostrophes, unicode, CJK, FTS5
 * operators and syntax characters as plain words, negation, prefixes and terms no passage holds.
 */
const EDGE_QUERIES = [
  ['quote-negation', '"rolling update" -StatefulSet'], ['hyphen', 'pod-disruption budget'], ['hyphen-tool', 'kube-proxy iptables'],
  ['operators', 'NOT AND OR NEAR'], ['or-word', 'minAvailable OR maxUnavailable'], ['quoted-term', '"maxSkew"'],
  ['apostrophe', "node's taints"], ['star', 'max*'], ['parens', '(eviction) API'], ['diacritics', 'café naïve résumé'],
  ['cjk', '日本語 ドキュメント'], ['single', 'PodDisruptionBudget'], ['colon', 'ports: 80'], ['one-letter', 'x'],
  ['only-negative', '-StatefulSet'], ['open-quote', '"unterminated quote'], ['dots', 'a.b.c kubectl.kubernetes.io'],
  ['underscores', '__init__ snake_case'], ['contraction', "don't won't"], ['upper-unicode', 'ÄÖÅ ÜBER'],
  ['version', '1.29 v1.30'], ['partial-terms', 'PodDisruptionBudget zebra'], ['near-call', 'NEAR(pod node)'],
  ['caret', '^eviction'], ['plus', 'C++ +replicas'], ['column-filter', 'title:Deployment'], ['slash', 'apps/v1 batch/v1'],
  ['email', 'kubernetes-security@googlegroups.com'], ['percent', '100% utilization'], ['digits-hyphen', '152511-080'],
];

/** Finnish paraphrases of benchmarks/finnish-dispatch/lookup.mjs and further Finnish queries. */
const FINNISH_QUERIES = [
  'Montako tallennetta Harmaahaikara-erään pakattiin?', '152511-080', 'Kuka saa antaa märälle erälle luovutusluvan marraskuussa?',
  'Mikä on marraskuun enimmäisveloitus yhdestä lähetyksestä?', 'How many recordings were in the Harmaahaikara delivery?',
  'Which unloading door was used for seal 152511-080?', 'Who can authorize release of moisture-exposed goods in November?',
  'What is the maximum handling charge for one affected shipment in November?',
  'luovutuslupa', 'märkä erä', 'Harmaahaikara', 'enimmäisveloitus', 'purkuovi sinetti', 'Niteitä', 'kosteusvaurio',
];

/** Synthetic sources of the small corpus that cover what the Kubernetes pages lack. */
export const SYNTHETIC_SOURCES = {
  'fi/ohje.md': '# Lähetysohje\n\n## Märkä erä\n\nMärälle erälle luovutusluvan antaa vuoropäällikkö 36 tunnin kuluessa.\nKosteusvaurio-ilmoitus tehdään lomakkeella K-09.\n\n## Enimmäisveloitus\n\nMarraskuun enimmäisveloitus yhdestä lähetyksestä on 78 euroa; sinetti 152511-080 purettiin ovelta PAJU 4.\n',
  'misc/syntax.md': '# Query syntax notes\n\n## Operators\n\nThe words AND, OR, NOT and NEAR appear here as plain words in prose.\nA "quoted phrase", node\'s name, pod-disruption and kube-proxy, don\'t and won\'t.\nVersion 1.29 and v1.30, a.b.c, __init__, snake_case, C++ and 100% utilization.\n\n## CJK\n\n日本語のドキュメント と 中文文档 示例。\n\n## Accents\n\nCafé, naïve résumé, ÄÖÅ and ÜBER.\n',
  'misc/notes.md': '# Notes\n\nShort notes on eviction.\n\n## Follow-up\n\nCheck the PodDisruptionBudget before draining a node.\n',
  'misc/plain.txt': 'plain text without headings that mentions PodDisruptionBudget and maxSkew once\nand a second line about rolling update pauses\n',
};

/** Kubernetes sources of the small corpus: the validation sources but the 200 KB API reference. */
export const SMALL_SOURCES = [...new Set(validation.map(entry => entry.source))].filter(source => !source.startsWith('reference/'));

/** CLI calls for one corpus; `{root}` stands for the corpus folder. */
function corpusCases(corpus, recorded) {
  const cases = [];
  const add = (id, args) => cases.push({ id, args });
  const search = (...args) => ['search', '{root}', ...args];
  const batch = requests => ['batch', '{root}', '--requests', JSON.stringify(requests)];
  if (corpus === 'k8s' || corpus === 'small') {
    const entries = corpus === 'small' ? validation.filter(entry => SMALL_SOURCES.includes(entry.source)) : validation;
    for (const entry of entries) {
      add(`val-search-${entry.id}`, search('--query', entry.query));
      add(`val-wide-${entry.id}`, search('--query', entry.query, '--limit', '10', '--budget', '6000'));
      add(`val-brief-${entry.id}`, search('--query', entry.query, '--brief'));
      add(`val-v1-${entry.id}`, batch({ v: 1, questions: [{ ask: entry.query, queries: [entry.query] }] }));
      add(`val-exact-${entry.id}`, search('--mode', 'exact', '--query', entry.phrase.split('\n')[0], '--path', entry.source, '--budget', '6000'));
      if (entry.refinedQuery) add(`val-refined-${entry.id}`, search('--query', entry.refinedQuery, '--limit', '10', '--budget', '6000'));
    }
    for (let at = 0; at < entries.length; at += 5) add(`val-batch-${at / 5 + 1}`, batch(entries.slice(at, at + 5).map(entry => ({ queries: [entry.query] }))));
    add('val-v1-grouped', batch({ v: 1, questions: entries.slice(0, 4).map(entry => ({ ask: entry.query, queries: [entry.query] })) }));
    // `--query=` keeps a query that starts with a dash a value, as an agent must write it.
    for (const [id, query] of EDGE_QUERIES) add(`edge-${id}`, search(`--query=${query}`));
    add('edge-auto-partial', search('--mode', 'auto', '--query', 'PodDisruptionBudget zebra'));
    add('edge-hybrid-missing', search('--mode', 'hybrid', '--query', 'PodDisruptionBudget'));
    add('edge-two-phrasings', search('--query', 'PodDisruptionBudget', '--query', 'eviction API'));
    add('edge-next', search('--query', 'rolling update', '--next', '--query', 'maxSkew', '--query', 'topology spread'));
    add('edge-path', search('--query', 'pods', '--path', 'concepts/workloads'));
    add('edge-path-file', search('--query', 'update', '--path', 'concepts/workloads/controllers/deployment.md', '--limit', '6'));
    add('edge-exclude', search('--query', 'pods', '--exclude', 'concepts'));
    add('edge-unknown-path', search('--query', 'pods', '--path', 'no/such/folder'));
    add('edge-scope', ['search', '{root}/concepts/workloads', '--query', 'rolling update']);
    add('edge-verify', search('--query', 'PodDisruptionBudget', '--verify'));
    add('edge-budget-cap', search('--query', 'Deployment', '--budget', '9000', '--limit', '20'));
    add('edge-small-budget', search('--query', 'Deployment rollout', '--budget', '256'));
    add('edge-limit-20', search('--query', 'container', '--limit', '20', '--brief'));
    add('exact-wide', search('--mode', 'exact', '--query', 'PodDisruptionBudget'));
    add('exact-alternatives', search('--mode', 'exact', '--query', 'kubectl drain', '--query', 'eviction API'));
    add('exact-unicode', search('--mode', 'exact', '--query', 'ÄÖÅ'));
    add('exact-none', search('--mode', 'exact', '--query', 'zebra-crossing-unlikely'));
    add('read-range', ['read', '{root}', 'concepts/workloads/pods/disruptions.md:1-40']);
    add('read-bare', ['read', '{root}', 'concepts/workloads/pods/disruptions.md']);
    add('read-line', ['read', '{root}', 'concepts/workloads/controllers/deployment.md:120', '--from', '2', '--lines', '10']);
    add('read-multi', ['read', '{root}', 'concepts/workloads/pods/disruptions.md:90-140', 'concepts/workloads/controllers/statefulset.md:1-30', 'no/such.md:1-5']);
    add('read-unknown', ['read', '{root}', 'concepts/workloads/pods/disruptions.md:99999']);
    add('read-budget', ['read', '{root}', 'concepts/workloads/controllers/deployment.md:1-400', '--budget', '600']);
    if (corpus === 'small') {
      add('read-synthetic', ['read', '{root}', 'misc/syntax.md', 'misc/notes.md', 'misc/plain.txt', 'fi/ohje.md']);
      add('fi-search', search('--query', 'märälle erälle luovutusluvan'));
      add('fi-exact', search('--mode', 'exact', '--query', 'PAJU 4'));
    } else {
      add('files', ['files', '{root}']);
      add('files-scoped', ['files', '{root}/concepts/workloads']);
      add('status', ['status', '{root}']);
    }
  }
  if (corpus === 'dispatch') {
    for (const [index, query] of FINNISH_QUERIES.entries()) {
      add(`fi-search-${index + 1}`, search('--query', query, '--limit', '4', '--budget', '1600'));
      if (index < 4) add(`fi-brief-${index + 1}`, search('--query', query, '--brief'));
    }
    add('fi-v1', batch({ v: 1, questions: FINNISH_QUERIES.slice(0, 4).map(ask => ({ ask })) }));
    add('fi-exact-seal', search('--mode', 'exact', '--query', '152511-080'));
    add('fi-exact-count', search('--mode', 'exact', '--query', 'Niteitä 37'));
    add('fi-exact-door', search('--mode', 'exact', '--query', 'PAJU 4', '--path', 'kuitit'));
    add('fi-exact-docx', search('--mode', 'exact', '--query', '36 tunnin', '--path', 'kiertokirjeet'));
    add('fi-read-png', ['read', '{root}', 'kuitit/L-50.png']);
    add('fi-read-docx', ['read', '{root}', 'kiertokirjeet/K-09.docx']);
    add('fi-read-xlsx', ['read', '{root}', 'liitteet/S-10.xlsx']);
    add('fi-read-txt', ['read', '{root}', 'paivakirjat/Kide/2025-11.txt:1-30']);
    add('fi-files', ['files', '{root}']);
    add('fi-files-kuitit', ['files', '{root}/kuitit']);
    add('fi-files-liitteet', ['files', '{root}/liitteet']);
    add('fi-status', ['status', '{root}']);
  }
  const seen = new Set(cases.map(item => JSON.stringify(item.args)));
  for (const item of recorded) {
    if (seen.has(JSON.stringify(item.args))) continue;
    seen.add(JSON.stringify(item.args));
    cases.push(item);
  }
  return cases;
}

/**
 * Collects the doktimoi calls of the recorded Claude runs with the corpus copy's path replaced
 * by `{root}`; --metrics is dropped (timings vary) and hybrid calls also run lexically, since
 * no embedding model may be downloaded for this check.
 */
async function recordedCases() {
  const { commandGroups } = await import('./agent-benchmark.mjs');
  const cases = { k8s: [], dispatch: [] };
  const base = path.join(repo, 'benchmarks/claude');
  const runs = (await fs.readdir(base, { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  let hybridKept = false;
  for (const run of runs) {
    const corpus = run.startsWith('receipts') ? 'dispatch' : 'k8s';
    const files = (await fs.readdir(path.join(base, run))).filter(name => name.endsWith('.events.jsonl')).sort();
    for (const name of files) {
      let count = 0;
      for (const line of (await fs.readFile(path.join(base, run, name), 'utf8')).split('\n')) {
        let event;
        try { event = JSON.parse(line); } catch { continue; }
        const content = Array.isArray(event?.message?.content) ? event.message.content : [];
        for (const part of content.filter(item => item.type === 'tool_use' && item.name === 'Bash')) {
          for (const words of commandGroups(part.input?.command ?? '') ?? []) {
            const at = words.findIndex(word => /(?:^|[\\/])doktimoi(?:\.mjs)?$/.test(word));
            if (at < 0 || !COMMANDS.includes(words[at + 1]) || !words[at + 2]) continue;
            const docs = /^(.*?[\\/]docs)(?=[\\/]|$)/i.exec(words[at + 2])?.[1];
            assert.ok(docs, `${run}/${name}: recorded root without a docs folder`);
            // The recorded root appears with either slash and letter case; references keep their own separators.
            const pattern = new RegExp(docs.split(/[\\/]/).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\\\/]'), 'gi');
            const args = words.slice(at + 1).filter(word => word !== '--metrics').map(word => word.replace(pattern, '{root}'));
            assert.ok(!args.some(word => /[A-Za-z]:[\\/]|AppData|doktimoi-bench-/.test(word)), `${run}/${name}: unmapped absolute path`);
            const id = `rec-${run.replace(/-0157-.*$/, '')}-${name.replace('.events.jsonl', '')}-${++count}`;
            const hybrid = args.indexOf('--mode') >= 0 && args[args.indexOf('--mode') + 1] === 'hybrid';
            if (!hybrid || !hybridKept) cases[corpus].push({ id, args });
            if (hybrid) {
              hybridKept = true;
              const at = args.indexOf('--mode');
              cases[corpus].push({ id: `${id}-lexical`, args: args.toSpliced(at, 2) });
            }
          }
        }
      }
    }
  }
  return cases;
}

/** The cited references of an output in order: passage headers, brief and v1 lines, exact-listing lines. */
export function refsOf(text) {
  const refs = [];
  let file;
  for (const line of text.split('\n')) {
    const passage = /^(?:E\d+ )?(\S+\.\w+:\S+?)(?: — .*)?$/.exec(line);
    const listed = /^ {2}(\S+?): /.exec(line);
    if (passage) { refs.push(passage[1]); file = undefined; }
    else if (/^\S+\.\w+$/.test(line)) file = line;
    else if (file && listed) refs.push(`${file}:${listed[1]}`);
    else if (!line.startsWith('  ')) file = undefined;
  }
  return refs;
}

/** Replaces what varies between runs: the corpus path, times, the lock age and the server lines of status. */
export function normalize(text, roots, command) {
  let clean = roots.reduce((value, root) => value.replaceAll(root, '{root}').replaceAll(root.replaceAll('\\', '/'), '{root}'), text);
  if (command === 'status') {
    clean = clean.replace(/updated \S+/, 'updated {time}').replace(/Index lock: held for .*/, 'Index lock: held')
      .split('\n').filter(line => !/^(?:Background server:|  )/.test(line)).join('\n');
  }
  return clean;
}

/** One case's comparable result: exit code, references, output hash, and the output itself when small. */
export function summarize(id, args, exit, stdout, stderr) {
  const digest = createHash('sha256').update(stdout).digest('hex');
  const before = withoutAbsenceSignals(stdout);
  return { id, args, exit, refs: refsOf(stdout), sha256: digest, bytes: Buffer.byteLength(stdout),
    ...(before !== stdout && { sha256BeforeSignals: createHash('sha256').update(before).digest('hex') }),
    ...(Buffer.byteLength(stdout) <= KEEP_TEXT_BYTES && { stdout }), ...(stderr && { stderr }) };
}

/** Runs one CLI call against `root` the way an agent does, through the background server when it runs. */
function runCli(args, root, roots) {
  const argv = args.map(word => word.replaceAll('{root}', root));
  const result = spawnSync(process.execPath, [cli, ...argv], { cwd: repo, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: 30 * 60 * 1000 });
  if (result.error) throw result.error;
  return { exit: result.status, stdout: normalize(result.stdout, roots, args[0]), stderr: normalize(result.stderr, roots, args[0]) };
}

// The absence signals of plan item T4 (term frequencies, literal exact-mode absence, the auto
// hint) were added on purpose after the fixtures were captured. An output that equals its
// fixture once they are taken out again changed only by them.
const SIGNAL_SENTENCES = [
  / ?(?:Query|Queries) [\d, ]+: no passage has every term\./g,
  / ?In no source(?: in scope)? as typed: [^.\]\n]*\./g,
  / ?Only inside longer words: [^.\]\n]*\./g,
  / ?Rare: [^.\]\n]*\./g,
  / ?First result lacks: (?:[^.\]\n]|\.(?=[^\s\]]))+\./g,
  / ?OCR or partial text in \d+ sources?: [^\]\n]*?\.(?=\]|$| [A-Z])/gm,
  / ?No line(?: in scope)? contains [^\]\n]*?\.(?=\]|$| [A-Z])/gm,
  / ?(?:All results match|Results? [\d, ]+ match(?:es)?) only by meaning and may lack the fact\./g,
];
const OLD_HINT = 'Lexical search ANDs the terms of a query: use fewer or rarer terms, one --query per phrasing, or --mode hybrid if semantic search is on.';

/** An output as it was before the T4 absence signals: their sentences removed, the old empty-result line and hint back. */
export function withoutAbsenceSignals(text) {
  let out = text
    .replace(/^(?:No passage matches any query term\.|No line of the \d+ indexed sources?(?: in scope)? contains .* \(case-insensitive\)\.)$/gm, 'No matching evidence.')
    .replace(/No query term is in any passage: try other word forms, synonyms or the documents' language(?:\.|, or --mode auto\.)/g, OLD_HINT)
    .replace(/Lexical search ANDs the terms of a query: use fewer or rarer terms, or one --query per phrasing(?:\.|, or --mode auto\.)/g, OLD_HINT);
  for (const sentence of SIGNAL_SENTENCES) out = out.replace(sentence, '');
  return out.replace(/\n\[\]$/gm, '');
}

/** A case result as a fixture stores it: a fresh capture needs no comparison hash. */
const fixtureCase = ({ sha256BeforeSignals, ...rest }) => rest;

/** Lists the differences between a captured and a current case result. */
export function differences(expected, actual) {
  const problems = [];
  if (expected.exit !== actual.exit) problems.push(`exit ${expected.exit} -> ${actual.exit}`);
  if ((expected.stderr ?? '') !== (actual.stderr ?? '')) problems.push(`stderr ${JSON.stringify(expected.stderr ?? '')} -> ${JSON.stringify(actual.stderr ?? '')}`);
  const at = expected.refs.findIndex((ref, index) => actual.refs[index] !== ref);
  if (at >= 0 || expected.refs.length !== actual.refs.length) {
    const first = at >= 0 ? at : Math.min(expected.refs.length, actual.refs.length);
    problems.push(`refs differ from #${first + 1}: ${JSON.stringify(expected.refs.slice(first, first + 3))} -> ${JSON.stringify(actual.refs.slice(first, first + 3))}`);
  }
  if (expected.sha256 !== actual.sha256 && expected.sha256 !== actual.sha256BeforeSignals) {
    problems.push(`output differs (${expected.bytes} -> ${actual.bytes} bytes)${expected.stdout !== undefined && actual.stdout !== undefined ? `:\n${lineDiff(expected.stdout, actual.stdout)}` : ''}`);
  }
  return problems;
}

/** The first differing lines of two outputs. */
function lineDiff(before, after) {
  const [a, b] = [before.split('\n'), after.split('\n')];
  const at = a.findIndex((line, index) => line !== b[index]);
  const first = at < 0 ? Math.min(a.length, b.length) : at;
  return [`    @@ line ${first + 1}`, ...a.slice(first, first + 3).map(line => `    - ${line}`), ...b.slice(first, first + 3).map(line => `    + ${line}`)].join('\n');
}

/** Copies the pinned Kubernetes corpus, or extracts and verifies the Finnish dispatch corpus, into `root`. */
async function prepareCorpus(corpus, root, scratch) {
  const { copyCorpus, verifyCorpus } = await import('./agent-benchmark.mjs');
  if (corpus === 'k8s') return copyCorpus(root);
  const extracted = path.join(scratch, 'dispatch-extracted');
  const JSZip = createRequire(path.join(repo, 'plugin/skills/doktimoi/package.json'))('jszip');
  const zip = await JSZip.loadAsync(await fs.readFile(path.join(repo, 'benchmarks/finnish-dispatch/corpus.zip')));
  for (const entry of Object.values(zip.files)) {
    if (entry.dir) continue;
    const target = path.join(extracted, ...entry.name.split('/'));
    assert.ok(!path.relative(extracted, target).startsWith('..'), `Unsafe archive entry: ${entry.name}`);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, await entry.async('nodebuffer'));
  }
  return verifyCorpus(extracted, root);
}

async function main() {
  const { values } = parseArgs({ options: {
    corpus: { type: 'string', multiple: true }, capture: { type: 'boolean', default: false },
    outputs: { type: 'string' }, keep: { type: 'boolean', default: false },
  } });
  const corpora = values.corpus ?? ['k8s', 'dispatch'];
  assert.ok(corpora.every(corpus => ['k8s', 'dispatch'].includes(corpus)), '--corpus takes k8s or dispatch');
  const recorded = await recordedCases();
  let failed = 0, intentional = 0;
  for (const corpus of corpora) {
    const scratch = await fs.mkdtemp(path.join(os.tmpdir(), `doktimoi-golden-${corpus}-`));
    const root = path.join(scratch, 'docs');
    const roots = [...new Set([root, realpathSync.native(scratch) + path.sep + 'docs'])];
    const started = performance.now();
    try {
      await prepareCorpus(corpus, root, scratch);
      const build = spawnSync(process.execPath, [cli, 'build', root], { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      assert.equal(build.status, 0, `build failed: ${build.stderr}`);
      const { files, chunks, changed, removed, hashedBytes, unsupported, warnings } = JSON.parse(build.stdout);
      const built = { files, chunks, changed, removed, hashedBytes, unsupported, warnings };
      const buildSeconds = Math.round(performance.now() - started) / 1000;
      const results = [];
      for (const { id, args } of corpusCases(corpus, recorded[corpus])) {
        const { exit, stdout, stderr } = runCli(args, root, roots);
        results.push(summarize(id, args, exit, stdout, stderr));
        if (values.outputs) {
          await fs.mkdir(path.join(values.outputs, corpus), { recursive: true });
          await fs.writeFile(path.join(values.outputs, corpus, `${id}.txt`), `${JSON.stringify(args)}\nexit ${exit}\n${stderr}\n----\n${stdout}`);
        }
      }
      const seconds = Math.round(performance.now() - started) / 1000;
      const fixture = path.join(fixtureDir, `${corpus}.json`);
      if (values.capture) {
        await fs.mkdir(fixtureDir, { recursive: true });
        await fs.writeFile(fixture, `${JSON.stringify({ corpus, build: built, cases: results.map(fixtureCase) }, null, 1)}\n`);
        console.log(`${corpus}: captured ${results.length} cases in ${seconds} s (build ${buildSeconds} s)`);
        continue;
      }
      const expected = JSON.parse(await fs.readFile(fixture, 'utf8'));
      const byId = new Map(results.map(result => [result.id, result]));
      const report = [];
      if (JSON.stringify(expected.build) !== JSON.stringify(built)) {
        failed++;
        report.push(`build summary differs: ${JSON.stringify(expected.build).slice(0, 300)} -> ${JSON.stringify(built).slice(0, 300)}`);
      }
      let same = 0;
      for (const want of expected.cases) {
        const got = byId.get(want.id);
        const problems = got ? differences(want, got) : ['case missing from this run'];
        if (!problems.length) { same++; continue; }
        if (INTENTIONAL[want.id]) { intentional++; report.push(`${want.id} (intentional: ${INTENTIONAL[want.id]})`); continue; }
        failed++;
        report.push(`${want.id} ${JSON.stringify(want.args).slice(0, 160)}\n  ${problems.join('\n  ')}`);
      }
      console.log(`${corpus}: ${same}/${expected.cases.length} identical in ${seconds} s (build ${buildSeconds} s)${report.length ? `\n${report.join('\n')}` : ''}`);
    } finally {
      spawnSync(process.execPath, [cli, 'stop', root], { cwd: repo });
      if (values.keep) console.log(`kept ${scratch}`);
      else await fs.rm(scratch, { recursive: true, force: true, maxRetries: 5 });
    }
  }
  if (failed) {
    console.log(`${failed} unexpected difference(s)${intentional ? `, ${intentional} intentional` : ''}`);
    process.exitCode = 1;
  }
}

/**
 * Runs the small-corpus cases in this process through the CLI's own `execute`, as the fast
 * parity test does: errors print as the CLI prints them.
 */
export async function runSmall(root) {
  const { execute, openProject } = await import('../plugin/skills/doktimoi/scripts/doktimoi.mjs');
  const project = await openProject(root);
  const roots = [root];
  try {
    const results = [];
    for (const { id, args } of corpusCases('small', [])) {
      const { exit, stdout, stderr } = await execute(project, cliRequest(args)).then(
        ({ output, notices }) => ({ exit: 0, stdout: `${output}\n`, stderr: notices.map(notice => `${notice}\n`).join('') }),
        error => ({ exit: 1, stdout: '', stderr: `doktimoi: ${error.message}\n` }));
      results.push(summarize(id, args, exit, normalize(stdout, roots, args[0]), normalize(stderr, roots, args[0])));
    }
    return results;
  } finally { await project.close(); }
}

/** Builds the request the CLI hands to `execute` for search, batch and read arguments. */
function cliRequest(args) {
  const { values, positionals, tokens } = parseArgs({ args: args.slice(2), allowPositionals: true, tokens: true, options: {
    query: { type: 'string', multiple: true }, mode: { type: 'string', default: 'lexical' }, next: { type: 'boolean', multiple: true },
    requests: { type: 'string' }, path: { type: 'string', multiple: true }, exclude: { type: 'string', multiple: true },
    budget: { type: 'string' }, limit: { type: 'string' }, brief: { type: 'boolean', default: false }, from: { type: 'string' },
    lines: { type: 'string' }, metrics: { type: 'boolean', default: false }, verify: { type: 'boolean', default: false },
  } });
  const { next, ...options } = values;
  if (next) {
    options.questions = [[]];
    for (const token of tokens) {
      if (token.kind === 'option' && token.name === 'next') options.questions.push([]);
      if (token.kind === 'option' && token.name === 'query') options.questions.at(-1).push(token.value);
    }
  }
  const scope = args[1].replace(/^\{root\}\/?/, '') || undefined;
  return { command: args[0], refs: positionals, values: scope ? { ...options, scope } : options, input: options.requests };
}

/** Copies the small corpus (validation sources plus synthetic ones) into `root`. */
export async function smallCorpus(root) {
  const manifest = JSON.parse(await fs.readFile(path.join(repo, 'examples/kubernetes/sources.json'), 'utf8'));
  for (const source of SMALL_SOURCES) {
    const raw = await fs.readFile(path.join(repo, 'examples/kubernetes/docs', ...source.split('/')));
    assert.equal(createHash('sha256').update(raw).digest('hex'), manifest.files.find(file => file.path === `docs/${source}`).sha256, `Corpus changed: ${source}`);
    await fs.mkdir(path.dirname(path.join(root, source)), { recursive: true });
    await fs.writeFile(path.join(root, source), raw);
  }
  for (const [source, text] of Object.entries(SYNTHETIC_SOURCES)) {
    await fs.mkdir(path.dirname(path.join(root, source)), { recursive: true });
    await fs.writeFile(path.join(root, source), text);
  }
}

/** Captures the small-corpus fixture of the fast parity test. */
async function captureSmall() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-golden-small-'));
  try {
    await smallCorpus(root);
    const results = await runSmall(root);
    await fs.mkdir(fixtureDir, { recursive: true });
    await fs.writeFile(path.join(fixtureDir, 'small.json'), `${JSON.stringify({ corpus: 'small', cases: results.map(fixtureCase) }, null, 1)}\n`);
    console.log(`small: captured ${results.length} cases`);
  } finally { await fs.rm(root, { recursive: true, force: true, maxRetries: 5 }); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--small')) await captureSmall();
  else await main();
}
