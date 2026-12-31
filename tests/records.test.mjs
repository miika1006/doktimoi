import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { openProject } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { convert } from '../plugin/skills/doktimoi/scripts/sources.mjs';
import { recordQuestion } from '../plugin/skills/doktimoi/scripts/records.mjs';

test('OCR records keep the recognition confidence of their image', async () => {
  const result = await convert('slips/a.png', Buffer.from('png'), { ocr: async () => ({ text: 'Packages: 9\nSeal: 0011', confidence: 93.4 }) });
  assert.deepEqual(result.records.map(record => [record.ocr, record.confidence]), [[true, 93]]);
});

test('a field read from a picture has the certainty of its own line', async () => {
  const { records } = await convert('slips/a.png', Buffer.from('png'), { ocr: async () => ({ text: 'Packages: 9\nSeal: 0011', confidence: 98,
    regions: [{ text: 'Packages: 9', bbox: [0, 0, 90, 20], confidence: 61 }, { text: 'Seal: 0011', bbox: [0, 30, 90, 50], confidence: 99 }] }) });
  assert.deepEqual(records[0].fields.map(field => [field.label, field.confidence]), [['Packages', 61], ['Seal', 99]]);
});

test('a value beside a box counts as unknown, whatever sign the text recognition gives the box', async () => {
  for (const text of ['Accepted: □ yes no', 'Accepted: yes □ no', 'Accepted: ■ yes □ no', 'Accepted: √ yes', 'Accepted: [x] yes']) {
    const { records } = await convert('a.png', Buffer.from('png'), { ocr: async () => ({ text, confidence: 97, regions: [] }) });
    assert.equal(records[0].fields[0].value, null, text);
  }
});

test('a lookup asks for the picture when a line of the passage it prints was hard to read', async () => {
  const answer = async confidence => {
    const picture = { text: 'Number: A-2\nLargest load: 3 200 kg', confidence: 97,
      regions: [{ text: 'Number: A-2', bbox: [0, 0, 90, 20], confidence: 100 }, { text: 'Largest load: 3 200 kg', bbox: [0, 30, 90, 50], confidence }] };
    const { records } = await convert('a.png', Buffer.from('png'), { ocr: async () => picture });
    const ctx = { sources: () => ['a.png'], records: async source => records.map(record => ({ ...record, source })), exactCandidates: () => new Set(), passages: async () => [],
      recordEvidence: async record => ({ ref: `${record.source}:${record.location}`, text: picture.text }) };
    const { reason, continuation } = await recordQuestion({ ask: 'What is the largest load of A-2?', lookup: { field: 'Number', value: 'A-2', in: { paths: ['a.png'] } } }, ctx);
    return [reason, continuation.split(' ')[0]];
  };
  assert.deepEqual(await answer(41), ['OCR operands confidence 41', 'inspect']);
  // Nearly every passage holds a line read with a little less than 95.
  assert.deepEqual(await answer(88), ['OCR operands confidence 97', 'no']);
});

test('compared OCR operands report their lowest confidence and ask for inspection only when it is low', async () => {
  const slips = { 'slips/a.png': ['4', 97], 'slips/b.png': ['9', 98] };
  const ctx = {
    sources: () => Object.keys(slips),
    records: async source => [{ source, location: 'ocr-lines:1-2', ocr: true, confidence: slips[source][1],
      visual: `.doktimoi/visuals/${source.slice(6, 7)}.png`, fields: [{ label: 'Packages', value: slips[source][0], confidence: slips[source][2] }] }],
    recordEvidence: async record => ({ ref: `${record.source}:${record.location}`, text: `Packages: ${record.fields[0].value}` }),
    passages: async () => [],
  };
  const ask = { ask: 'Which slip has most packages?', compare: { op: 'max', in: { paths: ['slips'] }, field: 'Packages' } };
  const confident = await recordQuestion(ask, ctx);
  assert.equal(confident.reason, 'OCR operands confidence 97');
  assert.equal(confident.continuation, 'no image check needed');
  assert.match(confident.value, /max 9/);
  slips['slips/a.png'][1] = 61;
  const uncertain = await recordQuestion(ask, ctx);
  assert.equal(uncertain.reason, 'OCR operands confidence 61');
  assert.equal(uncertain.continuation, 'inspect .doktimoi/visuals/a.png');
  // One unsure line on a clear page asks for a look too.
  Object.assign(slips['slips/a.png'], { 1: 98, 2: 72 });
  assert.equal((await recordQuestion(ask, ctx)).reason, 'OCR operands confidence 72');
  ctx.records = async source => [{ source, location: 'ocr-lines:1-2', ocr: true, fields: [{ label: 'Packages', value: slips[source][0] }] }];
  assert.equal((await recordQuestion(ask, ctx)).reason, 'OCR operands confidence unknown');
});

async function archive(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-records-'));
  const project = await openProject(root, { watch: true });
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  async function write(file, text) {
    await fs.mkdir(path.join(root, path.dirname(file)), { recursive: true });
    await fs.writeFile(path.join(root, file), text);
  }
  await write('forms/a.txt', 'Cases: 3\nTag: 0011\nColor: green');
  await write('forms/b.txt', 'Cases: 6\nTag: 0010\nColor: blue');
  await write('book.txt', '01. 2025-03-14 | Tag 0010 | Hub Bay\n02. 2025-03-15 | Tag 0011 | Hub Farm');
  await write('editions/current.md', 'Applies: 2025-02-01\n\nWhen the indicator is blue, choose Redelivery. Release only with written authority.');
  await write('editions/future.md', 'Applies: 2025-05-01\n\nWhen the indicator is blue, choose Discard.');
  await write('rates/data.json', JSON.stringify({ From: '2025-01-01', Class: 'Redelivery', 'GBP / case': '1.25', 'Max GBP / tag': '6.20' }));
  const request = {
    ask: 'Which shipment, and what charge applied?',
    compare: { in: { paths: ['forms'] }, field: 'Cases', unit: 'case', op: 'max' },
    join: { left: 'Tag', in: { paths: ['book.txt'] }, right: 'Tag' },
    asOf: { field: '@date' }, editions: [
      { in: { paths: ['editions'] }, start: 'Applies', match: 'Color' },
      { in: { paths: ['rates'] }, start: 'From', charge: { row: 'Class', rate: 'GBP / case', cap: 'Max GBP / tag', currency: 'GBP', group: 'Tag' } },
    ],
  };
  const run = async (q = request) => {
    const result = await project.retrieve({ v: 1, questions: [q] });
    for (const item of result.evidence) assert.ok((await project.read(item.ref, 1, 9999, 6000)).text.includes(item.text), item.ref);
    return { ...result.questions[0], text: result.evidence.map(e => e.text).join('\n') };
  };
  return { root, write, run, request, project };
}

test('extremum, exact join, dated editions and conditional charge round trip through read', async t => {
  const { run, request, write } = await archive(t);
  const first = await run();
  assert.equal(first.status, 'evidence', JSON.stringify(first));
  assert.match(first.value, /min\(6 × GBP 1.25, GBP 6.2\) = GBP 6.2/);
  assert.match(first.text, /Release only with written authority/);
  assert.doesNotMatch(first.text, /choose Discard/);
  const comparison = { ask: request.ask, compare: request.compare };
  await write('forms/a.txt', 'Cases: 8\nTag: 0011');
  assert.match((await run(comparison)).value, /max 8/);
  await write('forms/b.txt', 'Cases: 8\nTag: 0010');
  const tied = await run(comparison);
  assert.equal(tied.status, 'complete');
  assert.match(tied.value, /2\/2/);
  assert.match(tied.text, /0010/);
  assert.match(tied.text, /0011/);
  await write('forms/b.txt', 'Cases: unreadable\nTag: 0010');
  assert.equal((await run(comparison)).status, 'partial');
});

test('compare.where compares only the records holding a value, and a column with decimal points reads 19.498 as a decimal', async t => {
  const { write, project } = await archive(t);
  // The excerpt lists the cited rows only, so each of its lines, not the whole, is in the read.
  const run = async q => {
    const result = await project.retrieve({ v: 1, questions: [q] });
    for (const item of result.evidence) {
      const text = (await project.read(item.ref, 1, 9999, 6000)).text;
      for (const line of item.text.split('\n')) assert.ok(text.includes(line), `${item.ref}: ${line}`);
    }
    return { ...result.questions[0], text: result.evidence.map(e => e.text).join('\n') };
  };
  await write('economies.csv', 'country,year,gdp_trillion\nUnited States,2024,29.1844\nUnited States,2025,30.7697\nChina,2025,19.498\nChina,2026,40.1\n');
  const ask = 'largest economy in 2025';
  const base = { op: 'max', in: { paths: ['economies.csv'] }, field: 'gdp_trillion' };
  const year = await run({ ask, compare: { ...base, where: { year: '2025' } } });
  assert.equal(year.status, 'complete', JSON.stringify(year));
  assert.match(year.value, /max 30\.7697 \(1\/2\)/);
  assert.match(year.text, /United States/);
  assert.equal((await run({ ask, compare: { ...base, op: 'min', where: { year: 2025 } } })).value.match(/min 19\.498/)?.[0], 'min 19.498');
  assert.match((await run({ ask, compare: base })).value, /max 40\.1 \(1\/4\)/);
  const none = await run({ ask, compare: { ...base, where: { year: '2031' } } });
  assert.equal(none.status, 'partial');
  assert.match(none.reason, /no_record_matches where year=2031/);
  // lookup takes where too: one country's row of one year.
  const row = await run({ ask: 'China 2025', lookup: { in: { paths: ['economies.csv'] }, field: 'country', value: 'China', where: { year: '2025' } } });
  assert.match(row.value, /^1\//);
  assert.match(row.text, /19\.498/);
  assert.doesNotMatch(row.text, /40\.1/);
  // Without where, one ask word equal to one matched record's value picks that record and says so.
  const asked = await run({ ask: 'China GDP 2026', lookup: { in: { paths: ['economies.csv'] }, field: 'country', value: 'China' } });
  assert.equal(asked.status, 'complete', JSON.stringify(asked));
  assert.match(asked.value, /\(where year=2026 from the ask\)/);
  assert.match(asked.text, /40\.1/);
  assert.doesNotMatch(asked.text, /19\.498/);
  // No narrowing word, or a word that two records share, stays ambiguous.
  assert.equal((await run({ ask: 'China GDP', lookup: { in: { paths: ['economies.csv'] }, field: 'country', value: 'China' } })).status, 'ambiguous');
  assert.equal((await run({ ask: 'United States 2025 or 2024', lookup: { in: { paths: ['economies.csv'] }, field: 'country', value: 'United States' } })).status, 'ambiguous');
  // Without a decimal point elsewhere in the column, three digits after a dot stay ambiguous.
  await write('thousands.csv', 'item,count\nA,19.498\nB,7\n');
  assert.equal((await run({ ask: 'most', compare: { op: 'max', in: { paths: ['thousands.csv'] }, field: 'count' } })).status, 'partial');
});

test('folder paths may end in a slash, and a charge without a unit names the field to add', async t => {
  const { run, request } = await archive(t);
  const slashed = structuredClone(request);
  slashed.compare.in.paths = ['forms/'];
  slashed.editions[1].in.paths = ['rates/'];
  assert.match((await run(slashed)).value, /min\(6 × GBP 1.25, GBP 6.2\) = GBP 6.2/);
  delete slashed.compare.unit;
  const missing = await run(slashed);
  assert.equal(missing.status, 'partial');
  assert.equal(missing.reason, 'missing_unit');
  assert.match(missing.continuation, /add compare\.unit: the unit in the "GBP \/ case" label/);
});

test('duplicate join keys, conflicting editions and unbound operands retain evidence', async t => {
  const { write, run, request } = await archive(t);
  await write('book.txt', '01. 2025-03-14 | Tag 0010 | Hub Bay\n02. 2025-03-15 | Tag 0010 | Hub Farm');
  assert.match((await run()).reason, /duplicate_join/);
  await write('book.txt', '01. 2025-03-14 | Tag 0010 | Hub Bay');
  await write('editions/future.md', 'Applies: 2025-02-01\n\nWhen the indicator is blue, choose Discard.');
  assert.match((await run()).reason, /overlapping_editions/);
  await write('editions/future.md', 'Applies: 2025-05-01\n\nDiscard.');
  await write('rates/data.json', JSON.stringify({ From: '2025-01-01', Class: 'Redelivery', 'GBP / case': '1.25' }));
  const missing = await run();
  assert.equal(missing.status, 'partial');
  assert.match(missing.value, /max 6/);
  assert.doesNotMatch(missing.value, /min\(/);
  const lookup = { ask: 'Which?', lookup: { in: { paths: ['book.txt'] }, field: 'Tag', value: '10' } };
  assert.equal((await run(lookup)).status, 'no_evidence');
  await write('other.txt', 'Different field: 10');
  lookup.lookup.in.paths.push('other.txt');
  assert.equal((await run(lookup)).status, 'partial');
  const unknown = await run({ ask: 'Which?', compare: { ...request.compare, in: { paths: ['forms'], formats: ['txt'] }, field: 'Unrecognised' } });
  assert.equal(unknown.status, 'partial');
  assert.match(unknown.text, /Cases: [36]/);
  await write('forms/b.txt', 'Cases: 1,234\nTag: 0010');
  assert.match((await run({ ask: 'Which?', compare: request.compare })).reason, /invalid_quantity/);
});

// Exercise the published synthetic archive with real OCR and the existing answer scorer.
// These fixture-specific field bindings are deliberately confined to the integration test.
test('frozen archive yields both sourced nine-field answers', { skip: process.env.DOKTIMOI_TEST_OCR !== '1' }, async t => {
  const { default: Zip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  const { execFileSync } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-archive-replay-'));
  t.after(() => fs.rm(tmp, { recursive: true, force: true, maxRetries: 3 }));
  const root = path.join(tmp, 'docs');
  const fixture = new URL('../benchmarks/finnish-dispatch/', import.meta.url);
  const zip = await Zip.loadAsync(await fs.readFile(new URL('corpus.zip', fixture)));
  for (const file of zip.file(/^docs\//)) {
    const destination = path.join(tmp, file.name);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination, await file.async('nodebuffer'));
  }
  const project = await openProject(root);
  try {
    for (const december of [true, false]) {
      const select = folder => ({ paths: [folder] });
      const charge = { row: 'Luokka', rate: 'EUR / kolli', cap: 'Enintään EUR / sinetti', currency: 'EUR', group: 'Sinetti' };
      const question = {
        ask: 'Which shipment and fee?',
        ...(december
          ? { compare: { in: select('kuitit'), field: 'Kolleja', unit: 'kolli', op: 'max' } }
          : { lookup: { in: select('paivakirjat'), field: 'Erikoiserä', value: 'kuvatallenteet Harmaahaikara' } }),
        join: { left: 'Sinetti', in: select(december ? 'paivakirjat' : 'kuitit'), right: 'Sinetti' },
        asOf: { field: '@date' }, editions: [
          { in: select('kiertokirjeet'), start: 'Voimaan', match: 'Kosteuskortti' },
          { in: select('liitteet'), start: 'Voimassa alkaen', charge: december ? charge : { ...charge, quantity: 'Kolleja', unit: 'kolli' } },
        ],
      };
      const { questions: [q], evidence } = await project.retrieve({ v: 1, questions: [question] });
      assert.equal(q.status, 'evidence', JSON.stringify(q));
      for (const item of evidence) {
        const text = (await project.read(item.ref, 1, 9999, 6000)).text;
        // A sheet record cites its header and matched rows only, so each of its lines is in the read.
        if (/!rows:/.test(item.ref)) for (const line of item.text.split('\n')) assert.ok(text.includes(line), `${item.ref}: ${line}`);
        else assert.ok(text.includes(item.text), item.ref);
      }
      const slips = evidence.filter(e => e.ref.startsWith('kuitit/'));
      assert.equal(slips.length, december ? 3 : 1);
      for (const slip of slips) assert.ok(slip.visual);
      const extract = (e, regex) => { const m = regex.exec(e.text); assert.ok(m, e.ref); return m[1]; };
      const count = slip => Number(extract(slip, /Kolleja:\s*(\d+)/));
      const receipt = slips.toSorted((a, b) => count(b) - count(a))[0];
      const ledger = evidence.find(e => e.ref.startsWith('paivakirjat/'));
      const circular = evidence.find(e => e.ref.startsWith('kiertokirjeet/') && e.text.includes('käsittelyluokka'));
      const feeTable = evidence.find(e => e.ref.includes('Hinnasto!'));
      assert.ok(feeTable && evidence.some(e => e.ref.includes('Soveltaminen!') && e.text.includes('B1=')));
      const value = (value, ...sources) => {
        const paths = sources.map(e => e.ref.split(':')[0]);
        return december ? { value, sources: paths } : { arvo: value, lahteet: paths };
      };
      const seal = extract(receipt, /Sinetti:\s*(\S+)/);
      assert.equal(extract(ledger, /Sinetti (\S+)/), seal);
      assert.match(receipt.text, /Kosteuskortti: VIOLETTI/i);
      const disposition = value(extract(circular, /violetti, käsittelyluokka on ([^.]+)/i), receipt, circular);
      const hours = value(Number(extract(circular, /aikaisintaan (\d+) tunnin/)), circular);
      const fee = value(Number(/= EUR (\d+)/.exec(q.value)?.[1]), receipt, feeTable);
      const bay = value(extract(receipt, /Purkupaikka:\s*([^\n]+)/), receipt);
      const titles = value(Number(extract(ledger, /Niteitä (\d+)/)), ledger);
      const answer = december ? {
        packages: value(count(receipt), ...slips), seal: value(seal, receipt), bay,
        shipped: value(extract(ledger, /(\d{4}-\d\d-\d\d)/), ledger),
        destination: value(extract(ledger, /Määränpää (\S+)/), ledger), titles, disposition, hours, fee,
      } : {
        sinetti: value(seal, ledger), niteita: titles, ovi: bay, kolleja: value(count(receipt), receipt),
        luokka: disposition, tunnit: hours, maksu: fee,
        lupa: value(extract(circular, /ainoastaan (\S+)n kirjallisella luvalla/), circular),
        toteutunut: value(/lupa myönnetty (\d{4}-\d\d-\d\d)/i.exec(evidence.map(e => e.text).join('\n'))?.[1] ?? null),
      };
      const output = path.join(tmp, december ? 'december' : 'november');
      await fs.mkdir(output);
      await fs.writeFile(path.join(output, 'deterministic.answer.md'), JSON.stringify(answer));
      const score = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('check.mjs', fixture)),
        ...(december ? ['--receipts'] : []), output], { encoding: 'utf8' }));
      assert.equal(score.exact, true, JSON.stringify(score));
    }
    const lookup = JSON.parse(execFileSync(process.execPath,
      [fileURLToPath(new URL('lookup.mjs', fixture)), root, 'lexical'], { encoding: 'utf8' }));
    const hits = new Set(lookup.rows.filter(row => row.rank != null).map(row => row.language + ':' + row.source));
    for (const language of ['fi', 'en']) {
      for (const source of ['paivakirjat/Kide/2025-11.txt', 'kuitit/L-50.png']) {
        assert.ok(hits.has(language + ':' + source), 'Previously found lexical passage missing for ' + language + ': ' + source);
      }
    }
  } finally { await project.close(); }
});

test('a reversed date range prevents definitive edition selection', async t => {
  const { run, write } = await archive(t);
  await write('editions/current.md', 'Applies: 2025-01-01\nExpires: 2025-04-30\n\nRedelivery requires approval.');
  await write('editions/future.md', 'Applies: 2025-07-01\nExpires: 2025-03-01\n\nOther rules.');
  const answer = await run({ ask: 'Redelivery?', asOf: '2025-03-14',
    editions: [{ in: { paths: ['editions'] }, start: 'Applies', end: 'Expires' }] });
  assert.equal(answer.status, 'partial');
  assert.match(answer.reason, /invalid_edition_range/);
});

test('exact lookup binds aliases to original multiline CSV fields and rejects competing bindings', async t => {
  const { write, run } = await archive(t);
  await write('records.csv', 'Item,Identifier,Note\n003,004,"first\nsecond"\n012,100,ordinary');
  const inTable = { formats: ['csv'] };
  const ask = lookup => run({ ask: 'Find record', lookup: { in: inTable, ...lookup } });
  const multiline = await ask({ field: ['Note', 'Summary'], value: 'first\nsecond' });
  assert.equal(multiline.status, 'complete');
  assert.match(multiline.text, /003/);
  assert.equal((await ask({ field: 'Identifier', value: '4' })).status, 'no_evidence');
  const ambiguous = await ask({ field: ['Identifier', 'Item'], value: '004' });
  assert.equal(ambiguous.status, 'ambiguous');
  assert.match(ambiguous.reason, /ambiguous_field/);
});

test('a lookup on a label no record has cites one example and lists the labels that exist', async t => {
  const { write, run } = await archive(t);
  await write('records.csv', 'Item,Identifier,Note\n003,004,first\n012,100,ordinary\n013,101,third');
  const answer = await run({ ask: 'Find record', lookup: { in: { formats: ['csv'] }, field: 'Colour', value: 'red' } });
  assert.equal(answer.status, 'partial');
  assert.equal(answer.reason, 'unknown_field Colour');
  assert.match(answer.continuation, /use a field from: Item, Identifier, Note/);
  assert.equal(answer.evidence.length, 1);
});

test('a lookup in a CSV, TSV or sep= file cites the header line and the matched row only, once per chunk', async t => {
  const { write, project } = await archive(t);
  const note = 'filler text for the row '.repeat(3);
  const rows = Array.from({ length: 40 }, (_, i) => [`ID${i}`, i, `${note}${i}`]);
  await write('rows.csv', ['Key,Qty,Note', ...rows.map(([key, qty, text]) => `${key},${qty},"${text}\nsecond line"`)].join('\n'));
  await write('rows.tsv', ['Key\tQty\tNote', ...rows.map(row => row.join('\t'))].join('\n'));
  await write('rows-sep.csv', 'sep=;\n' + ['Key;Qty;Note', ...rows.map(row => row.join(';'))].join('\n'));
  for (const file of ['rows.csv', 'rows.tsv', 'rows-sep.csv']) {
    const result = await project.retrieve({ v: 1, questions: [{ ask: 'Find', lookup: { in: { paths: [file] }, field: 'Key', value: 'ID30' } }] });
    assert.equal(result.questions[0].status, 'complete', file);
    const lines = result.evidence.flatMap(item => item.text.split('\n'));
    assert.ok(lines.length <= 3, file + ' ' + lines.length);
    assert.ok(lines.some(line => line.startsWith('row 32:') && line.includes('"ID30"')), file);
    assert.ok(lines.every(line => /^(columns|row \d+):/.test(line)), file);
    assert.ok(!lines.some(line => line.startsWith('row 33:')), file);
    for (const item of result.evidence) {
      const read = (await project.read(item.ref, 1, 9999, 6000)).text;
      for (const line of item.text.split('\n')) assert.ok(read.includes(line), file + ' ' + line);
    }
  }
  const quoted = await project.retrieve({ v: 1, questions: [{ ask: 'Find', lookup: { in: { paths: ['rows.csv'] }, field: 'Key', value: 'ID7' } }] });
  assert.match(quoted.evidence.map(item => item.text).join('\n'), /second line/);
});

test('rows cited from one chunk merge into one excerpt that earlier stages share', async () => {
  const rows = [3, 5, 9].map(row => ({ source: 'a.csv', location: 'csv-lines:1-30', row, fields: [{ label: 'Qty', value: String(row) }] }));
  const ctx = {
    sources: () => ['a.csv'], records: async () => rows, passages: async () => [],
    recordEvidence: async record => ({ ref: 'a.csv:csv-lines:1-30', rows: true,
      text: ['row 1: 1="Key" | 2="Qty"', ...(record.row ? [`row ${record.row}: 1="K" | 2="${record.row}"`] : [])].join('\n') }),
  };
  const answer = await recordQuestion({ ask: 'Largest?', compare: { op: 'max', in: { paths: ['a.csv'] }, field: 'Qty' } }, ctx);
  assert.equal(answer.evidence.length, 1);
  assert.deepEqual(answer.evidence[0].text.split('\n').map(line => line.split(':')[0]), ['row 1', 'row 3', 'row 5', 'row 9']);
  assert.equal(answer.intermediates[0].evidence[0], answer.evidence[0]);
});

test('a lookup cites at most three unmatched layouts and counts the others', async () => {
  const layouts = { 'a.txt': 'Tag', 'b.txt': 'One', 'c.txt': 'Two', 'd.txt': 'Three', 'e.txt': 'Four' };
  const ctx = {
    sources: () => Object.keys(layouts), exactCandidates: () => new Set(), passages: async () => [],
    records: async source => [{ source, location: 'lines:1-1', fields: [{ label: layouts[source], value: '10' }] }],
    recordEvidence: async record => ({ ref: record.source + ':1', text: record.fields[0].label }),
  };
  const answer = await recordQuestion({ ask: 'Which?', lookup: { in: { paths: ['x'] }, field: 'Tag', value: '99' } }, ctx);
  assert.equal(answer.reason, 'unknown_layout b.txt (+3 other layouts)');
  assert.equal(answer.evidence.length, 3);
});

test('an edition lookup with no applicable file lists the start dates it found, or says none had one', async t => {
  const { run } = await archive(t);
  const ask = paths => run({ ask: 'Which?', asOf: '2025-01-01', editions: [{ in: { paths }, start: 'Applies' }] });
  assert.match((await ask(['editions'])).reason, /^no_applicable_edition 2025-01-01; editions found: editions\/current\.md 2025-02-01, editions\/future\.md 2025-05-01$/);
  assert.match((await ask(['forms'])).reason, /no file with a single start date|uncertain_edition/);
});

test('records from front matter, fenced or indented code and prose paragraphs are kept but flagged', async () => {
  const text = ['---', 'title: Pod Security', 'weight: 20', '---', '',
    'To achieve this, you can: run the checks below. The cluster then rejects pods',
    'that break the policy and records an event', 'for each one of them.', '',
    '```yaml', 'apiVersion: v1', 'kind: Pod', '', 'metadata: x', '```', '',
    '    if err := run(); err != nil {', '    message, err := greet("x")', '',
    'LÄHETE', 'Sinetti: 152511-080', 'Paketteja: 7', '',
    '| Profile | Description |', '| --- | --- |', '| Baseline | Minimal |'].join('\n');
  const { records } = await convert('guide.md', Buffer.from(text));
  const flags = records.map(record => [record.fields.map(field => field.label).join(','),
    ['meta', 'code', 'prose', 'table'].filter(flag => record[flag]).join(',')]);
  assert.deepEqual(flags.filter(([labels]) => labels), [
    ['title,weight', 'meta'], ['To achieve this, you can', 'prose'], ['apiVersion,kind', 'code'], ['metadata', 'code'],
    ['if err,message, err', 'code'], ['Sinetti,Paketteja', ''], ['Profile,Description', 'table'],
  ]);
});

test('a spreadsheet lookup prints its header and matched rows, not whole passages or note rows', async t => {
  // The open-records workbook: free-text notes above each sheet's table, two politicians on "other".
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-sheet-'));
  await fs.copyFile(new URL('../benchmarks/corpora/open-records/docs/people/deaths.xlsx', import.meta.url), path.join(root, 'deaths.xlsx'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  await project.sync();
  const lookup = value => project.retrieve({ v: 1, questions: [{ ask: value, lookup: { in: { paths: ['deaths.xlsx'] }, field: 'Profession', value } }] });
  const result = await lookup('politician');
  const text = result.evidence.map(e => e.text).join('\n');
  assert.equal(result.questions[0].evidence.length, 1, JSON.stringify(result.questions[0]));
  assert.match(text, /Fidel Castro/);
  assert.match(text, /Jo Cox/);
  assert.match(text, /B5="Profession"/);
  assert.doesNotMatch(text, /Antonin Scalia|For the sake/);
  // The note rows never mention the value, so only the two matches decide the status.
  assert.match(result.questions[0].reason, /multiple_records/);
});

test('a lookup prefers an exact value, falls back to one equal but for case, and ignores layouts that cannot hold the value', async t => {
  const { write, project } = await archive(t);
  const ask = async (value, paths = ['staff']) => (await project.retrieve({ v: 1, questions: [{ ask: value, lookup: { in: { paths }, field: 'Code', value } }] })).questions[0];
  await write('staff/codes.csv', 'Code,Owner\nAB-1,Ada\nab-1,Bea\nXY-9,Cy\n');
  // Exact wins even though another value differs only by case.
  const exact = await ask('AB-1');
  assert.equal(exact.status, 'complete', JSON.stringify(exact));
  assert.doesNotMatch(exact.value, /ignoring case/);
  // No exact match: the caseless one is taken and named.
  const caseless = await ask('xy-9');
  assert.equal(caseless.status, 'complete', JSON.stringify(caseless));
  assert.match(caseless.value, /matched XY-9 ignoring case/);
  // A second layout without a Code field that never mentions the value does not make a match partial.
  await write('staff/notes.txt', 'Room: 4\nFloor: 2');
  assert.equal((await ask('XY-9')).status, 'complete');
  // A layout without the field that does mention the value could hold another match.
  await write('staff/more.txt', 'Label: XY-9\nOwner: Dee');
  const doubt = await ask('XY-9');
  assert.equal(doubt.status, 'partial', JSON.stringify(doubt));
  assert.match(doubt.reason, /unknown_layout/);
});

test('a lookup without a match shows the longer values that contain it, or the values its where field does have', async t => {
  const { write, project } = await archive(t);
  await write('fleet.csv', 'Unit,Depot,Inspected,State\nTruck 7,"Oulu, North",2019,open\nTruck 7,"Oulu, North",2020,open\nTruck 7,"Oulu, North",2021,closed\nVan AB-1-2,"Turku, South",2030,open\n');
  const run = async (field, value, where) => {
    const result = await project.retrieve({ v: 1, questions: [{ ask: value, lookup: { in: { paths: ['fleet.csv'] }, field, value, ...(where && { where }) } }] });
    return { ...result.questions[0], text: result.evidence.map(e => e.text).join('\n') };
  };
  for (const near of [await run('Unit', 'van'), await run('Depot', 'Turku', { Inspected: '2030' }), await run('Inspected', '2030', { Depot: 'Turku' })]) {
    assert.equal(near.status, 'evidence', JSON.stringify(near));
    assert.match(near.reason, /^no_exact_value, 1 longer values contain it$/);
    assert.match(near.text, /Van AB-1-2/);
    assert.doesNotMatch(near.text, /Truck/);
  }
  // Part of an identifier is another identifier.
  const identifier = await run('Unit', 'AB-1');
  assert.equal(identifier.status, 'no_evidence', JSON.stringify(identifier));
  assert.equal(identifier.text, '');
  // The year exists for another unit or for none: either way the unit's own years are named.
  for (const year of ['2030', '2044']) {
    const missing = await run('Unit', 'Truck 7', { Inspected: year });
    assert.equal(missing.status, 'no_evidence', JSON.stringify(missing));
    assert.ok(missing.value.includes(`(no Inspected=${year}; Truck 7 has Inspected 2019 to 2021)`), missing.value);
    assert.match(missing.text, /2019[^]*2021/);
    assert.doesNotMatch(missing.text, /2020|Van/);
  }
  assert.match((await run('Unit', 'Truck 7', { State: 'sold' })).value, /has State open, closed\)/);
  // A where field that the records lack is still an error of the request.
  assert.match((await run('Unit', 'Truck 7', { Colour: 'red' })).reason, /no_record_matches where Colour=red/);
});

test('calculate divides or subtracts fields of a record and the one joined to it', async t => {
  const { write, project } = await archive(t);
  await write('output.csv', 'Plant,Year,Amount\nNorth,2023,400.5\nNorth,2024,300.25\nSouth,2024,1000\nWest,2024,19.498\n');
  await write('staff.csv', 'Plant,Year,Amount\nNorth,2024,7\nSouth,2024,0\nWest,2024,many\n');
  const run = async (plant, op, table = 'staff.csv', year = '2024') => (await project.retrieve({ v: 1, questions: [{ ask: plant,
    lookup: { in: { paths: ['output.csv'] }, field: 'Plant', value: plant, where: { Year: '2024' } },
    join: { left: 'Plant', in: { paths: [table] }, right: 'Plant', where: { Year: year } },
    calculate: { op, left: 'Amount', right: 'Amount' } }] })).questions[0];
  const ratio = await run('North', 'divide');
  assert.equal(ratio.status, 'complete', JSON.stringify(ratio));
  assert.match(ratio.value, /; 300\.25 ÷ 7 ≈ 42\.8929$/);
  const fall = await run('North', 'subtract', 'output.csv', '2023');
  assert.match(fall.value, /; 300\.25 − 400\.5 = −100\.25 \(−25\.0312% of 400\.5\)$/);
  assert.match((await run('West', 'subtract', 'output.csv')).value, /; 19\.498 − 19\.498 = 0 \(0% of 19\.498\)$/);
  assert.match((await run('South', 'divide')).reason, /division_by_zero/);
  assert.match((await run('West', 'divide')).reason, /invalid_quantity many/);
  await assert.rejects(project.retrieve({ v: 1, questions: [{ ask: 'x', lookup: { in: { paths: ['output.csv'] }, field: 'Plant', value: 'North' }, calculate: { op: 'divide', left: 'Amount', right: 'Amount' } }] }), /calculate requires a join/);
});

test('negative numbers are compared and calculated, whatever sign marks them', async t => {
  const { write, project } = await archive(t);
  await write('result.csv', 'Region,Budget,Actual (EUR),Heat\nNorth,-200,-50.5,-12.5 C\nSouth,1000,0,3 C\nEast,"1,5",7,4 C\nWest,−300,–80,−40 C\n');
  await write('people.csv', 'Region,Count\nNorth,40\nSouth,-3\n');
  await write('odd.csv', 'Region,Sum\nNorth,(200)\nSouth,5\n');
  const compare = async (op, field, paths = ['result.csv']) => (await project.retrieve({ v: 1, questions: [{ ask: 'x', compare: { op, in: { paths }, field } }] })).questions[0];
  for (const [op, field, value] of [['min', 'Budget', 'min −300'], ['max', 'Budget', 'max 1000'], ['min', 'Actual (EUR)', 'min −80'], ['min', 'Heat', 'min −40'], ['max', 'Heat', 'max 4']]) {
    const answer = await compare(op, field);
    assert.equal(answer.status, 'complete', JSON.stringify(answer));
    assert.ok(answer.value.startsWith(`${value} (1/4)`), answer.value);
  }
  // Brackets can mean a negative sum or a note, so such a value still leaves the answer partial.
  assert.match((await compare('min', 'Sum', ['odd.csv'])).reason, /invalid_quantity \(200\)/);
  const run = async (region, op, left, table, right) => (await project.retrieve({ v: 1, questions: [{ ask: region,
    lookup: { in: { paths: ['result.csv'] }, field: 'Region', value: region }, join: { left: 'Region', in: { paths: [table] }, right: 'Region' },
    calculate: { op, left, right } }] })).questions[0].value;
  assert.match(await run('North', 'divide', 'Budget', 'people.csv', 'Count'), /; −200 ÷ 40 = −5$/);
  assert.match(await run('South', 'divide', 'Budget', 'people.csv', 'Count'), /; 1000 ÷ −3 ≈ −333\.3333$/);
  // A percentage of a negative number would have the wrong sign.
  assert.match(await run('West', 'subtract', 'Budget', 'result.csv', 'Budget'), /; −300 − −300 = 0$/);
  assert.match(await run('North', 'subtract', 'Budget', 'people.csv', 'Count'), /; −200 − 40 = −240 \(−600% of 40\)$/);
});

test('a comparison of many records shows the five nearest the result', async t => {
  const { write, project } = await archive(t);
  await write('days.csv', 'Day,Load\n' + Array.from({ length: 40 }, (_, i) => `d${i + 1},${(i * 7) % 40}`).join('\n') + '\n');
  const result = await project.retrieve({ v: 1, questions: [{ ask: 'busiest day', compare: { op: 'max', in: { paths: ['days.csv'] }, field: 'Load' } }] });
  assert.equal(result.questions[0].status, 'complete');
  assert.match(result.questions[0].value, /max 39 \(1\/40\).*\(nearest 5 shown\)$/);
  assert.deepEqual(result.evidence.flatMap(e => [...e.text.matchAll(/"d\d+" \| 2="(\d+)"/g)]).map(m => Number(m[1])).sort(), [35, 36, 37, 38, 39]);
});

test('a lookup with more matches than fit shows their number and the first of them', async t => {
  const { write, project } = await archive(t);
  await write('parts.csv', 'Code,Group,Note\n' + Array.from({ length: 300 }, (_, i) => `P${i},valve,${'spare part for the long line '.repeat(3)}${i}`).join('\n') + '\n');
  const { questions: [answer], evidence } = await project.retrieve({ v: 1, questions: [{ ask: 'valves', lookup: { in: { paths: ['parts.csv'] }, field: 'Group', value: 'valve' } }] });
  assert.equal(answer.status, 'partial');
  assert.equal(answer.reason, 'output_cap');
  assert.equal(answer.value, '300/300');
  assert.match(evidence.map(e => e.text).join('\n'), /"P0"/);
  assert.match(answer.continuation, /^read parts\.csv:/);
});

test('a guessed sheet range points to the passage holding its first row or names the last row', async t => {
  const { default: xlsx } = await import('../plugin/skills/doktimoi/node_modules/xlsx/xlsx.js');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-range-'));
  const workbook = xlsx.utils.book_new();
  const rows = [['Item', 'Note'], ...Array.from({ length: 40 }, (_, i) => [`Item ${i + 1}`, 'x'.repeat(120)])];
  xlsx.utils.book_append_sheet(workbook, xlsx.utils.aoa_to_sheet(rows), 'Stock');
  await fs.writeFile(path.join(root, 'stock.xlsx'), xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' }));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  await project.sync();
  const read = await project.read('stock.xlsx', 1, 9999, 400);
  const ranges = [...new Set([...JSON.stringify(read).matchAll(/Stock!rows:\d+-\d+/g)].map(m => m[0]))];
  assert.ok(ranges.length > 1, ranges.join(', '));
  const [, first, last] = ranges[1].match(/rows:(\d+)-(\d+)/).map(Number);
  const end = rows.length;
  const ref = async r => (await project.retrieve({ v: 1, questions: [{ ask: 'items', refs: [r] }] })).questions[0];
  const inside = await ref(`stock.xlsx:Stock!rows:${first + 1}-${last + 5}`);
  assert.match(inside.reason, /^obsolete_ref/);
  assert.equal(inside.continuation, `read stock.xlsx:Stock!rows:${first}-${last}`);
  const past = await ref(`stock.xlsx:Stock!rows:${end + 5}-${end + 9}`);
  assert.match(past.reason, new RegExp(`sheet ends at row ${end}\\)$`));
  // read returns the passages an inexact range overlaps, and names them.
  const [, firstStart, firstEnd] = ranges[0].match(/rows:(\d+)-(\d+)/).map(Number);
  const spanning = await project.read(`stock.xlsx:Stock!rows:${firstEnd - 1}-${first + 1}`, 1, undefined, 6000);
  assert.match(spanning.text, new RegExp(`Item ${firstEnd - 2}\\b`));
  assert.match(spanning.text, new RegExp(`Item ${first}\\b`));
  assert.match(spanning.continuation, /No passage has exactly this range; showing the passages it overlaps/);
  assert.ok(firstStart >= 1);
  await assert.rejects(project.read(`stock.xlsx:Stock!rows:${end + 5}-${end + 9}`), /Unknown or obsolete chunk/);
});

test('join.where picks one row of a target table that has a row per year', async t => {
  const { write, project } = await archive(t);
  await write('t/sales.csv', 'region,year,revenue\nNorth,2024,5\nSouth,2024,9\nSouth,2025,4\n');
  await write('t/staff.csv', 'Region Name,Year,Headcount\nSouth,2023,11\nSouth,2024,12\nNorth,2024,7\n');
  const base = { ask: 'staff of the top region', compare: { op: 'max', in: { paths: ['t/sales.csv'] }, field: 'revenue', where: { year: '2024' } } };
  const join = { left: 'region', in: { paths: ['t/staff.csv'] }, right: 'Region Name' };
  const without = (await project.retrieve({ v: 1, questions: [{ ...base, join }] })).questions[0];
  assert.match(without.reason, /duplicate_join South/);
  const result = await project.retrieve({ v: 1, questions: [{ ...base, join: { ...join, where: { Year: 2024 } } }] });
  assert.equal(result.questions[0].status, 'complete', JSON.stringify(result.questions[0]));
  const text = result.evidence.map(e => e.text).join('\n');
  assert.match(text, /"South" \| 2="2024" \| 3="12"/);
  assert.doesNotMatch(text, /"11"/);
});
