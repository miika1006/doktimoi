import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkReachable, download } from '../plugin/skills/doktimoi/scripts/network.mjs';
import { createExtraction, TESSDATA_URL } from '../plugin/skills/doktimoi/scripts/extraction.mjs';
import { modelFile } from '../plugin/skills/doktimoi/semantic/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'plugin');
const cli = path.join(root, 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs');

/** Starts a local HTTP server; `handle` answers each request. */
async function server(t, handle) {
  const requests = [];
  const sockets = new Set();
  const instance = http.createServer((request, response) => { requests.push(request.url); handle(request, response); });
  instance.on('connection', socket => { sockets.add(socket); socket.on('close', () => sockets.delete(socket)); });
  await new Promise(resolve => instance.listen(0, '127.0.0.1', resolve));
  t.after(() => { for (const socket of sockets) socket.destroy(); return new Promise(resolve => instance.close(resolve)); });
  return { url: `http://127.0.0.1:${instance.address().port}`, requests };
}

function withEnv(t, values) {
  const saved = Object.fromEntries(Object.keys(values).map(key => [key, process.env[key]]));
  Object.assign(process.env, values);
  t.after(() => { for (const [key, value] of Object.entries(saved)) value === undefined ? delete process.env[key] : process.env[key] = value; });
}

async function tempDir(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-net-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return dir;
}

test('a download that stops sending data fails after the stall time, naming the host', async t => {
  withEnv(t, { DOKTIMOI_NETWORK_TIMEOUT: '1' });
  const { url } = await server(t, (request, response) => { response.writeHead(200); response.write('partial'); });
  const started = Date.now();
  await assert.rejects(download(`${url}/eng.traineddata.gz`), error => {
    assert.match(error.message, /^could not reach 127\.0\.0\.1:\d+ \(no data for 1s\)$/);
    return true;
  });
  assert.ok(Date.now() - started < 5000, 'the stall timeout ended the download');
});

test('HTTP errors, HTML pages and bad timeout settings are reported plainly', async t => {
  const { url } = await server(t, (request, response) => {
    if (request.url === '/page') { response.writeHead(200, { 'content-type': 'text/html' }); response.end('<html>login</html>'); return; }
    response.writeHead(404); response.end();
  });
  await assert.rejects(download(`${url}/missing`), /could not reach 127\.0\.0\.1:\d+ \(HTTP 404\)/);
  await assert.rejects(checkReachable(`${url}/page`), /could not reach .*HTTP 200 text\/html/);
  await assert.rejects(checkReachable('http://127.0.0.1:1/'), /could not reach 127\.0\.0\.1:1 \(fetch failed/);
  withEnv(t, { DOKTIMOI_NETWORK_TIMEOUT: 'soon' });
  await assert.rejects(download(`${url}/missing`), /DOKTIMOI_NETWORK_TIMEOUT must be 1-3600 seconds/);
});

test('unreachable OCR language data leaves images unOCRed with a warning instead of hanging', async t => {
  const dir = await tempDir(t);
  const { url, requests } = await server(t, (request, response) => { response.writeHead(503); response.end(); });
  withEnv(t, { DOKTIMOI_OCR: 'auto', DOKTIMOI_OCR_CACHE: path.join(dir, 'cache'), DOKTIMOI_OCR_LANG_PATH: url });
  const extraction = createExtraction(path.join(dir, 'visuals'));
  const image = await fs.readFile(path.join(root, '..', 'examples', 'formats', 'approval.png'));
  const first = await extraction.ocr(image);
  assert.match(first.unavailable, /^could not reach 127\.0\.0\.1:\d+ \(HTTP 503\); set DOKTIMOI_OCR_LANG_PATH/);
  assert.match(first.text, /OCR was unavailable/);
  assert.equal(first.confidence, null);
  assert.ok(first.visual, 'the image is still saved for inspection');
  await extraction.ocr(Buffer.concat([image, Buffer.from([0])])).catch(() => {});
  assert.equal(requests.length, 1, 'one failed download is not retried for every image in the run');
  await extraction.close();
});

test('a local language folder is read without the network and invalid data is refused', async t => {
  const dir = await tempDir(t);
  const data = path.join(dir, 'tessdata');
  await fs.mkdir(data);
  await fs.writeFile(path.join(data, 'eng.traineddata'), '<html>captive portal</html>');
  withEnv(t, { DOKTIMOI_OCR: 'auto', DOKTIMOI_OCR_LANGUAGES: 'eng', DOKTIMOI_OCR_CACHE: path.join(dir, 'cache'), DOKTIMOI_OCR_LANG_PATH: data });
  const extraction = createExtraction(path.join(dir, 'visuals'));
  const result = await extraction.ocr(await fs.readFile(path.join(root, '..', 'examples', 'formats', 'approval.png')));
  assert.match(result.unavailable, /^OCR language data for eng from .+ is not a traineddata file/);
  await assert.rejects(fs.stat(path.join(dir, 'cache', 'eng.traineddata')), { code: 'ENOENT' });
  await extraction.close();
});

test('build reports unavailable OCR in status and retries those files, while search keeps working', async t => {
  const dir = await tempDir(t);
  const docs = path.join(dir, 'docs');
  await fs.mkdir(docs);
  await fs.copyFile(path.join(root, '..', 'examples', 'formats', 'approval.png'), path.join(docs, 'approval.png'));
  await fs.writeFile(path.join(docs, 'guide.md'), '# Guide\n\nThe approval limit is described here.\n');
  const { url, requests } = await server(t, (request, response) => { response.writeHead(503); response.end(); });
  const env = { ...process.env, DOKTIMOI_OCR: 'auto', DOKTIMOI_OCR_CACHE: path.join(dir, 'cache'), DOKTIMOI_OCR_LANG_PATH: url, DOKTIMOI_NO_SERVER: '1' };
  // Asynchronous, so this process's test server can answer the CLI.
  const run = (...args) => new Promise(resolve => execFile(process.execPath, [cli, ...args], { env, encoding: 'utf8', timeout: 120000, windowsHide: true },
    (error, stdout, stderr) => resolve({ status: error ? error.code ?? 1 : 0, stdout, stderr })));
  const built = await run('build', docs);
  assert.equal(built.status, 0, built.stderr);
  assert.match(built.stdout, /Image OCR unavailable; could not reach 127\.0\.0\.1:\d+ \(HTTP 503\)/);
  const status = (await run('status', docs)).stdout;
  assert.match(status, /^OCR unavailable: images in 1 source\(s\) are not searchable, e\.g\. approval\.png: could not reach/m);
  assert.match((await run('search', docs, '--query', 'approval limit')).stdout, /guide\.md/);
  const before = requests.length;
  assert.equal((await run('build', docs)).status, 0);
  assert.ok(requests.length > before, 'build retried the file whose images were not OCRed');
});

test('the default OCR data URL still matches the bundled tesseract.js', async () => {
  const worker = await fs.readFile(path.join(root, 'skills', 'doktimoi', 'node_modules', 'tesseract.js', 'src', 'worker-script', 'index.js'), 'utf8');
  assert.ok(worker.includes(`${TESSDATA_URL}/\${lang}/4.0.0_best_int`), 'tesseract.js changed its language data URL; update ensureLanguageData');
});

test('only a caller with the user\'s consent downloads a missing model; the file host must answer first', async t => {
  withEnv(t, { DOKTIMOI_NETWORK_TIMEOUT: '10' });
  const dir = await tempDir(t), here = path.join(dir, 'here.gguf'), downloads = [];
  await fs.writeFile(here, 'GGUF and more');
  // Stands in for node-llama-cpp, which knows the models on this computer and downloads the others.
  const resolve = async (uri, { directory, download }) => {
    assert.equal(directory, dir);
    if (uri === here || uri === 'hf:a/b/here.gguf') return here;
    if (download === false) throw new Error(`No model file found at "${uri}"`);
    downloads.push(uri);
    return here;
  };
  const find = (uri, download) => modelFile(uri, resolve, { directory: dir, download });
  for (const uri of [here, 'hf:a/b/here.gguf']) assert.equal(await find(uri), here);
  // A search, the unread list, a sync or a session start: nothing is fetched, whatever form the address has.
  for (const uri of ['hf:a/b/c.gguf', 'hf:a/b:Q8_0', 'https://huggingface.co/a/b/resolve/main/c.gguf', 'hf.co/a/b:Q8_0']) {
    await assert.rejects(find(uri), /^Error: The embedding model is not on this computer\. With the user's consent, run embed to download it/, uri);
  }
  // A path names a file of the user, which embed cannot fetch either.
  for (const uri of ['/none/model.gguf', 'C:\\none\\model.gguf']) for (const download of [false, true]) await assert.rejects(find(uri, download), /^Error: No model file found at/, uri);
  // Nor is it deleted when it is no model, unlike a web page that a proxy answered with.
  const own = path.join(dir, 'own.safetensors'), page = path.join(dir, 'page.gguf');
  await Promise.all([own, page].map(file => fs.writeFile(file, '<html>')));
  await assert.rejects(modelFile(own, async () => own), /^Error: QMD_EMBED_MODEL names .*own\.safetensors, which is not a GGUF model/);
  await assert.rejects(modelFile('hf:a/b/page.gguf', async () => page), /^Error: The downloaded model hf:a\/b\/page\.gguf is not a GGUF file .* removed /);
  assert.deepEqual((await fs.readdir(dir)).sort(), ['here.gguf', 'own.safetensors']);
  // A repository that does not exist answers 401/404 online and fails to connect offline: either way no download starts.
  await assert.rejects(find('hf:doktimoi-test-missing/none/none.gguf', true), /^Error: Cannot download the semantic search model: could not reach huggingface\.co \(.+\)\. Allow huggingface\.co/);
  assert.deepEqual(downloads, []);
  assert.equal(await find('https://models.example/c.gguf', true), here);
  assert.deepEqual(downloads, ['https://models.example/c.gguf']);
});
