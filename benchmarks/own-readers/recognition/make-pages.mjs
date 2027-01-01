/** Draws the scanned pages of a few test PDFs as the product does, into work/recognition/pages. */
import fs from 'node:fs';
import path from 'node:path';
import { CORPORA, product, workIn } from '../paths.mjs';
const { createExtraction } = await product('scripts/extraction.mjs');
const FILES = [
  'ely-pdf/docs/Tulostavoiteasiakirja_2021_Hämeen_ELY.pdf',
  'ely-pdf/docs/Muut levähavainnot 2014_yhteenveto.pdf',
  'ely-pdf/docs/10T_YSTS_aloituskuulutusmalli_Käyhkää_Ruokolahti.pdf',
  'business-office/docs/BOB W2 COMPANY Z edit.pdf',
  'business-office/docs/Document A - Email Thread Task 8 Veterans.pdf',
  'pdf-office/docs/federal/federal-register-2020-17221.pdf',
  'pdf-office/docs/cisa/bod-18-01.pdf',
];
workIn('recognition');
fs.mkdirSync('pages', { recursive: true });
const nothing = async () => ({ running: true, read: async () => ({ lines: [], confidence: 0 }), close() {} });
for (const file of FILES) await createExtraction('pages', null, nothing).pdf(fs.readFileSync(path.join(CORPORA, file)));
console.log(fs.readdirSync('pages').length, 'pages');
