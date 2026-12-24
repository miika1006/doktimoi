/**
 * Text recognition for pictures and scanned pages: fetches PaddleOCR's open models (Apache-2.0) once into a
 * per-user cache and has ocr-reader.mjs read with them, in a process of its own. Pictures never leave the computer.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { atomicWrite, hash, ifMissing } from './extraction.mjs';
import { download, NO_TELEMETRY } from './network.mjs';

/** Where the models are published by their makers; DOKTIMOI_OCR_MODELS names a mirror or folder instead. */
export const MODELS_URL = 'https://huggingface.co/PaddlePaddle';

// Each model with the commit it is pinned to and the SHA-256 of its files. The .yml holds a reader's characters.
const FINDER = { name: 'PP-OCRv6_tiny_det_onnx', commit: '2ba1506c0380b8f0b03dd142459aac66d4421f6c',
  onnx: '193bab7a04fca699a6c82e6abb5b81bdb28177f0abd4062552b04908dafb19f8' };
/** Reads every Latin alphabet, Chinese and Japanese. */
const READER = { name: 'PP-OCRv6_small_rec_onnx', commit: 'b8f84f0b80c529de40b4fbb3544b84fa7233a513',
  onnx: '5435fd747c9e0efe15a96d0b378d5bd157e9492ed8fd80edf08f30d02fa24634', yml: 'ab078671bb49f06228eadccd34f1bb501e157f7a047095ffb943ba81512c77d1' };
/**
 * Readers for the scripts it does not know, used next to it when one of their languages is chosen. PaddleOCR's Arabic
 * one is not among them: it leaves out numbers written with 0-9.
 */
const SCRIPT_READERS = [
  { languages: 'rus ukr bel bul mkd srp kaz kir mon tgk tat', name: 'cyrillic_PP-OCRv5_mobile_rec_onnx', commit: '2cef88145434beb8afa9dd82d77d799eb1ad7b29',
    onnx: '5371ee1ddaa7983cc62d0818d99e982b6804638c85e4f960d59a574094e172e5', yml: '5c76cc91fa98410178a09f498db10050d0ec1634a660053d3005ab7be581f501' },
  { languages: 'ell', name: 'el_PP-OCRv5_mobile_rec_onnx', commit: '8152b89d2ee0e1d4c92decab75fe75e5e3d836b6',
    onnx: '2acf17fcaea2bc81b878e311e6263b8885f48bb03796f75f9f30ed3242bbaa6d', yml: '17d85b2fe2d2f24cd4ab07bcbc33e0c126859b956ced36e281dc65e2d0c1f0bf' },
  { languages: 'kor', name: 'korean_PP-OCRv5_mobile_rec_onnx', commit: '5c6f574b8e2230adf4287b33e736d71b9fabd28e',
    onnx: '92f0b7785e64fc9090106a241cf4c1eb97472824558272751b88a2a4476d3a08', yml: 'f757fa1c40e99edcf27e9cce879b93eb2a51fa46f5ef39095689b8c37dd75998' },
  { languages: 'hin mar nep san', name: 'devanagari_PP-OCRv5_mobile_rec_onnx', commit: '251aec19e36739540d35e2cc943f6aa7503b98e5',
    onnx: 'cb789212ce96c69d3e74728ae4309d179281d68cb3945d0616b67cafab41c986', yml: '9bd172dd26440c8ce94d1cde5d5baea6aefdc7cf3c5c8492e0beedef656d4e54' },
  { languages: 'tam', name: 'ta_PP-OCRv5_mobile_rec_onnx', commit: '0db89798af0d5218fad9ea7ace0557526e9077f1',
    onnx: 'c6d2b682d2a0ea4cb1fccdba295976f93fd439964d16cdc666cadef531accbee', yml: '88a28f5a1bb30cabe38a0985cb5e6619fa4f0c7c78e57a08274674228c5219a6' },
  { languages: 'tel', name: 'te_PP-OCRv5_mobile_rec_onnx', commit: 'f1197c83430241c58c64b0952b3a80366d04eeba',
    onnx: '8238bfc46d4cffe720ed6706e3842802467343497428693ff2bfb4e6b3caa36b', yml: 'acebbe53f1831bf28ddfed75aedf58225d7aa5d09100c1d5a9140a2a53b137ce' },
  { languages: 'tha', name: 'th_PP-OCRv5_mobile_rec_onnx', commit: '1d4adbbafb1034a2fd6618498575b81ea7b69f69',
    onnx: '27618be66018f8598ac0a526a593f9f1cebf794e7eded93428e8fb016e537f5f', yml: 'f6ba7fefc38ca1ff398ddafa75d67d16e0b3757c4e6c833adffee98a981766c9' },
];
/**
 * The letters beyond a-z that each language uses; `any` where every letter of the model is as likely. Codes with an
 * underscore are Tesseract's names, which a setting of an earlier version may hold.
 */
const LETTERS = { eng: '', ind: '', msa: '', swa: '', tgl: '', fin: 'åäöšž', swe: 'åäöé', nor: 'æøåéèêóòô', dan: 'æøåé', isl: 'áðéíóúýþæö', fao: 'áðíóúýæø',
  sme: 'áčđŋšŧž', est: 'äõöüšž', lav: 'āčēģīķļņšūž', lit: 'ąčęėįšųūž', deu: 'äöüß', nld: 'éèëïóöü', ltz: 'äéëöü', fra: 'àâæçéèêëîïôœùûüÿ',
  ita: 'àèéìíîòóùú', spa: 'áéíñóúü', por: 'áâãàçéêíóôõúü', cat: 'àçéèíïóòúü', glg: 'áéíñóúü', eus: 'ñç', ron: 'ăâîșțşţ', sqi: 'çë', mlt: 'ċġħżàèìòù',
  hun: 'áéíóöőúüű', pol: 'ąćęłńóśźż', ces: 'áčďéěíňóřšťúůýž', slk: 'áäčďéíĺľňóôŕšťúýž', slv: 'čšž', hrv: 'čćđšž', bos: 'čćđšž',
  tur: 'çğıİöşüâîû', aze: 'çəğıİöşü', cym: 'âêîôûŵŷäëïöü', gle: 'áéíóú', gla: 'àèìòù', afr: 'áéèêëíîïóôöúû', epo: 'ĉĝĥĵŝŭ', lat: 'æœ',
  bre: 'ñùê', cos: 'àèìòù', oci: 'àáçèéíïòóúü', fry: 'âêîôûúäëïöü', hat: 'èòà', kmr: 'çêîşû', que: 'ñ', fil: 'ñ', ceb: 'ñ', jav: 'éè', sun: 'é', mri: 'āēīōū', uzb: '',
  srp_latn: 'čćđšž', jpn: 'any', chi: 'any', chi_sim: 'any', chi_tra: 'any' };

/**
 * The readers a language setting needs, and the letters to expect.
 * @param {string} languages three-letter codes such as eng+fin
 */
export function readersFor(languages) {
  const codes = languages.split('+');
  const scripts = SCRIPT_READERS.filter(reader => reader.languages.split(' ').some(code => codes.includes(code)));
  const unknown = codes.filter(code => !(code in LETTERS) && !SCRIPT_READERS.some(reader => reader.languages.split(' ').includes(code)));
  if (unknown.length) throw new Error(`no text recognition for ${unknown.join(', ')}; DOKTIMOI_OCR_LANGUAGES takes ${[...Object.keys(LETTERS), ...SCRIPT_READERS.map(reader => reader.languages)].join(' ').split(' ').sort().join(', ')}`);
  const letters = codes.map(code => LETTERS[code] ?? '');
  return [{ ...READER, letters: letters.includes('any') ? null : letters.join('') }, ...scripts.map(reader => ({ ...reader, letters: null }))];
}

/** The per-user folder of the models. */
function cacheFolder(env = process.env) {
  return env.DOKTIMOI_OCR_CACHE || path.join(env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'doktimoi', 'ocr');
}

/** The path of one file of a model, fetched unless the cache holds it with the right content. */
async function modelFile({ name, commit, ...hashes }, kind) {
  const file = path.join(cacheFolder(), `${name}-${commit.slice(0, 8)}.${kind}`);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const cached = await ifMissing(fs.readFile(file));
  if (cached && hash(cached) === hashes[kind]) return file;
  const mirror = process.env.DOKTIMOI_OCR_MODELS?.replace(/[\\/]$/, '');
  try {
    const data = !mirror || /^https?:\/\//i.test(mirror)
      ? await download(mirror ? `${mirror}/${name}/inference.${kind}` : `${MODELS_URL}/${name}/resolve/${commit}/inference.${kind}`)
      : await fs.readFile(path.join(mirror, name, `inference.${kind}`));
    // A proxy or captive portal can answer with a page of its own instead of the file.
    if (hash(data) !== hashes[kind]) throw new Error(`${name}/inference.${kind} from ${mirror || MODELS_URL} is not the expected file`);
    await atomicWrite(file, data);
  } catch (error) { throw new Error(`${error.message}; set DOKTIMOI_OCR_MODELS to a mirror or folder with <model>/inference.${kind}`, { cause: error }); }
  return file;
}

/** Starts text recognition for the languages, fetching its models first when they are not here yet. Rejects with a reason. */
export async function startRecognition(languages) {
  const finder = await modelFile(FINDER, 'onnx');
  const readers = [];
  for (const reader of readersFor(languages)) readers.push({ model: await modelFile(reader, 'onnx'), characters: await modelFile(reader, 'yml'), letters: reader.letters });
  // Half the processors, at most four: more gain little, and the computer is in use.
  return startReader({ finder, readers, threads: Math.max(1, Math.min(4, os.availableParallelism() >> 1)), runtime: process.env.DOKTIMOI_OCR_RUNTIME });
}

/**
 * Starts the reading process (`script`, see ocr-reader.mjs) and waits until its models are loaded. `running` turns
 * false when it has crashed. A native runtime that crashes while it loads is replaced by the WebAssembly one, which
 * `install` adds on such a computer.
 * @returns {Promise<{ runtime: string, running: boolean, read: (picture: Buffer) => Promise<{ lines: { text: string, bbox?: number[], confidence?: number }[], confidence: number }>, close: () => Promise<void> }>}
 */
export async function startReader(settings, script = fileURLToPath(new URL('./ocr-reader.mjs', import.meta.url))) {
  const child = spawn(process.execPath, [script, 'read-pictures'],
    { stdio: ['ignore', 'ignore', 'pipe', 'ipc'], serialization: 'advanced', windowsHide: true, env: { ...process.env, ...NO_TELEMETRY } });
  let errors = '', waiting;
  child.stderr.on('data', data => { errors = `${errors}${data}`.slice(-2000); });
  const settle = (action, value) => { const job = waiting; waiting = undefined; job?.[action](value); };
  child.on('message', message => 'error' in message ? settle('reject', new Error(message.error)) : settle('resolve', message));
  const exited = new Promise(resolve => {
    child.on('exit', resolve);
    // A process that never started has no exit.
    child.on('error', error => { settle('reject', error); if (!child.pid) resolve(); });
  });
  // After a crash "close" follows once stderr is read; it never comes after an own disconnect().
  child.on('close', (code, signal) => settle('reject',
    new Error(`text recognition stopped (${signal ?? `exit ${code}`})${errors.trim() ? `: ${errors.trim().split('\n').at(-1)}` : ''}`)));
  /** One request at a time; the callers queue their pictures. */
  const ask = message => new Promise((resolve, reject) => {
    waiting = { resolve, reject };
    child.send(message, error => { if (error) settle('reject', error); });
  });
  const close = async () => { if (child.connected) child.disconnect(); await exited; };
  try {
    const { runtime } = await ask({ settings });
    return { runtime, read: async picture => (await ask({ picture })).result, close, get running() { return child.connected; } };
  } catch (error) {
    const crashed = !child.connected;
    await close();
    if (!crashed || settings.runtime) throw error;
    return startReader({ ...settings, runtime: 'wasm' }, script).catch(second => { throw new Error(`${error.message}; ${second.message}`, { cause: error }); });
  }
}
