/**
 * A page in each of the seven scripts that have a model of their own, read by today's engine and by ours. The product fetches the models, some 80 MB, and
 * checks them. The pages need fonts for the scripts, such as Noto. Argument: one of the languages below, all without it.
 */
import path from 'node:path';
import { MODELS, library, models, product, workIn } from '../paths.mjs';
import { productReader, shim } from './shim.mjs';
const pages = {
  rus: ['Noto Sans', 'Договор на обслуживание 2026', 'Годовая плата составляет 4 250 евро.', 'Срок уведомления: три месяца.'],
  ell: ['Noto Sans', 'Σύμβαση συντήρησης 2026', 'Η ετήσια αμοιβή είναι 4 250 ευρώ.', 'Προθεσμία ειδοποίησης: τρεις μήνες.'],
  kor: ['Noto Sans CJK KR', '유지보수 계약 2026', '연간 요금은 4,250유로입니다.', '통지 기간: 3개월'],
  hin: ['Noto Sans Devanagari', 'रखरखाव अनुबंध 2026', 'वार्षिक शुल्क 4250 यूरो है।', 'सूचना अवधि: तीन महीने'],
  tam: ['Noto Sans Tamil', 'பராமரிப்பு ஒப்பந்தம் 2026', 'ஆண்டு கட்டணம் 4250 யூரோ.', 'அறிவிப்பு காலம்: மூன்று மாதங்கள்'],
  tel: ['Noto Sans Telugu', 'నిర్వహణ ఒప్పందం 2026', 'వార్షిక రుసుము 4250 యూరోలు.', 'నోటీసు వ్యవధి: మూడు నెలలు'],
  tha: ['Noto Sans Thai', 'สัญญาบำรุงรักษา 2026', 'ค่าธรรมเนียมรายปี 4250 ยูโร', 'ระยะเวลาแจ้งล่วงหน้า: สามเดือน'],
};
const { createCanvas } = library('@napi-rs/canvas');
const { readersFor, startRecognition } = await product('scripts/ocr.mjs');
workIn('recognition');
const { createReader } = await productReader();
for (const [language, [font, ...lines]] of Object.entries(pages).filter(([name]) => !process.argv[2] || name === process.argv[2])) {
  await (await startRecognition(language)).close();
  const canvas = createCanvas(1400, 120 + 90 * lines.length),
    g = canvas.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#000';
  g.font = `44px "${font}", sans-serif`;
  lines.forEach((line, n) => g.fillText(line, 80, 110 + 90 * n));
  const { finder } = models(),
    readers = readersFor(language).map(({ name, commit, letters }) => {
      const file = path.join(MODELS, `${name}-${commit.slice(0, 8)}`);
      return { model: `${file}.onnx`, characters: `${file}.yml`, letters };
    });
  const read = {};
  for (const [name, runtime] of Object.entries({ today: undefined, own: { ort: shim(2) } }))
    read[name] = (await (await createReader({ finder, readers, threads: 2, runtime })).read(canvas.toBuffer('image/png'))).lines
      .map(line => line.text)
      .join('\n');
  const flat = text => text.replace(/\s/g, '');
  const right = lines.filter(line => flat(read.today).includes(flat(line))).length;
  console.log(language, read.today === read.own ? 'the same' : `DIFFERENT\n${read.today}\n--\n${read.own}`, `${right} of ${lines.length} lines right`);
}
process.exit(0);
