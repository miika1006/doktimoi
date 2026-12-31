#!/usr/bin/env node
/**
 * Downloads the documents of a corpus that keeps only their addresses and hashes, because their
 * licence is unclear or they are large. Files that are there already with the right hash stay.
 *
 * `url` in sources.json is a plain address, or `<address of a ZIP>#<member>`: the member alone is read by
 * range requests, so that one PDF out of an archive of a gigabyte costs a few hundred kilobytes.
 *
 * node benchmarks/corpora/fetch-docs.mjs benchmarks/corpora/ely-pdf
 */
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { inflateRawSync } from 'node:zlib';

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
// curl follows the proxy settings of the machine; Node's own fetch does not in every supported version.
const get = async (url, range) => (await promisify(execFile)('curl', ['-fsSL', '--retry', '3', '--max-time', '120', ...(range ? ['-r', range] : []), url],
  { encoding: 'buffer', maxBuffer: 1 << 28, windowsHide: true })).stdout;

/**
 * One member of a remote ZIP. `read(range)` gives the bytes of an HTTP range.
 * // shortcut: no ZIP64 and a file list under 1 MB, upgrade when an archive needs more
 */
export async function zipMember(read, name) {
  const tail = await read('-1000000'), end = tail.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  if (end < 0) throw new Error('No ZIP file list');
  const size = tail.readUInt32LE(end + 12);
  if (size > end) throw new Error('The ZIP file list is too long');
  for (let at = end - size; at < end;) {
    const [names, extra, comment] = [28, 30, 32].map(offset => tail.readUInt16LE(at + offset));
    if (tail.toString('utf8', at + 46, at + 46 + names) === name) {
      const start = tail.readUInt32LE(at + 42), length = tail.readUInt32LE(at + 20), head = await read(`${start}-${start + 29}`);
      const from = start + 30 + head.readUInt16LE(26) + head.readUInt16LE(28), bytes = await read(`${from}-${from + length - 1}`);
      return tail.readUInt16LE(at + 10) === 8 ? inflateRawSync(bytes) : bytes;
    }
    at += 46 + names + extra + comment;
  }
  throw new Error(`${name} is not in the ZIP`);
}

async function main() {
  const [corpus] = process.argv.slice(2);
  if (!corpus) throw new Error('Usage: fetch-docs.mjs <corpus directory>');
  const waiting = JSON.parse(await fs.readFile(path.join(corpus, 'sources.json'), 'utf8')), root = path.resolve(corpus, 'docs') + path.sep;
  let fetched = 0, failed = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let entry; entry = waiting.shift();) {
      const file = path.resolve(corpus, entry.local);
      try {
        if (!file.startsWith(root)) throw new Error('outside docs/');
        if (await fs.readFile(file).then(bytes => sha256(bytes) === entry.sha256, () => false)) continue;
        const [url, member] = entry.url.split('#');
        const bytes = member ? await zipMember(range => get(url, range), decodeURIComponent(member)) : await get(url);
        if (sha256(bytes) !== entry.sha256) throw new Error('the hash differs');
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(file, bytes);
        fetched++;
      } catch (error) { failed++; console.error(`${entry.local}: ${error.message.split('\n')[0]}`); }
    }
  }));
  console.log(`${fetched} fetched, ${failed} failed`);
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
