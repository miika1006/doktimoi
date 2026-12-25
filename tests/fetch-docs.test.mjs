import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipMember } from '../benchmarks/corpora/fetch-docs.mjs';

const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), '../plugin/skills/doktimoi/package.json'));

test('one member of a remote ZIP is read by ranges, packed or not', async () => {
  const JSZip = require('jszip'), zip = new JSZip();
  zip.file('0000001.pdf', 'x'.repeat(5000), { compression: 'DEFLATE' });
  zip.file('päätös.pdf', 'stored', { compression: 'STORE', comment: 'a comment' });
  const all = await zip.generateAsync({ type: 'nodebuffer' }), ranges = [];
  const read = async range => {
    ranges.push(range);
    const [from, to] = range.split('-');
    return from === '' ? all.subarray(-Number(to)) : all.subarray(Number(from), Number(to) + 1);
  };
  assert.equal(String(await zipMember(read, '0000001.pdf')), 'x'.repeat(5000));
  assert.equal(String(await zipMember(read, 'päätös.pdf')), 'stored');
  assert.equal(ranges.length, 6);
  await assert.rejects(zipMember(read, 'other.pdf'), /not in the ZIP/);
});
