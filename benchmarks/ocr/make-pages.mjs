/**
 * Makes test pages whose text is known, printed from this repository's corpora and scanned in the browser.
 *
 *   node benchmarks/ocr/make-pages.mjs scans <output> <seed>    26 pages as PDF, each as an office scan and a poor scan
 *   node benchmarks/ocr/make-pages.mjs layouts <output> <seed>  41 pages as JPEG: columns, forms, tables, turned and skewed
 *   node benchmarks/ocr/make-pages.mjs signs <output>           20 pages as JPEG: signs, code, numbers and names in five fonts
 *
 * Needs Playwright with Chromium. Pages depend on the installed fonts (Liberation, Carlito, Caladea, DejaVu), so
 * compare readers on pages made on one computer. A new seed gives pages no reader was adjusted to.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const [kind, output, seedText] = process.argv.slice(2);
const seed = Number(seedText);
if (!['scans', 'layouts', 'signs'].includes(kind) || !output || kind !== 'signs' && !Number.isInteger(seed)) throw new Error('Usage: node make-pages.mjs scans|layouts|signs <output> <seed>');

const CORPORA = fileURLToPath(new URL('../corpora/', import.meta.url));
const FONTS = ['Liberation Serif', 'Carlito', 'Liberation Sans', 'Caladea', 'DejaVu Sans'];
/** A4 at 150 dpi, as the browser lays it out. */
const SHEET = { width: 1240, height: 1754 };
/** An ordinary scan at 180 dpi. */
const SCAN = { width: 1488, height: 2105, blur: 0.6, contrast: 0.93, noise: 16, quality: 0.75, paper: '#fbfaf7', noiseSeed: 5 };

/** Repeatable whole numbers below n. The lowest bits of this generator repeat soon, so a caller may drop some. */
function randomNumbers(state, dropBits) {
  return n => {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return (state >> dropBits) % n;
  };
}

const sources = (corpus, pattern, size) => fs.readdirSync(path.join(CORPORA, corpus, 'docs'), { recursive: true })
  .map(file => path.join(CORPORA, corpus, 'docs', file)).filter(file => pattern.test(file) && fs.statSync(file).size > size).sort();
const escaped = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const withoutFrontMatter = text => text.replace(/^---[\s\S]*?\n---\n/, '');
const withoutLinks = text => text.replace(/<[^>]+>/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');

/** Prints a page (a PNG as base64) as a scanner gives it: lower resolution, blur, less contrast, noise, turned a little. */
async function scanned(browser, data, look) {
  const page = await browser.newPage({ viewport: { width: 100, height: 100 } });
  await page.setContent('<body></body>');
  const url = await page.evaluate(async ({ data, width, height, paper, blur, contrast, noise, quality, angle, turn = 0, noiseSeed }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas'), onItsSide = turn % 180 !== 0;
    [canvas.width, canvas.height] = onItsSide ? [height, width] : [width, height];
    const context = canvas.getContext('2d');
    context.fillStyle = paper;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.filter = `blur(${blur}px) contrast(${contrast})`;
    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate((angle + turn) * Math.PI / 180);
    context.globalCompositeOperation = 'multiply';
    context.drawImage(image, -width / 2, -height / 2, width, height);
    context.setTransform(1, 0, 0, 1, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    let state = noiseSeed;
    for (let i = 0; i < pixels.data.length; i += 4) {
      state = (state * 1103515245 + 12345) & 0x7fffffff;
      const change = (state / 0x7fffffff - 0.5) * noise;
      for (const channel of [0, 1, 2]) pixels.data[i + channel] += change;
    }
    context.putImageData(pixels, 0, 0);
    return canvas.toDataURL('image/jpeg', quality);
  }, { data, ...look });
  await page.close();
  return url;
}

/** Law, notes, a manual and tables of amounts, each page once as an ordinary scan and once as a poor one. */
async function scans(browser) {
  const random = randomNumbers(seed, 8);
  const suppliers = ['Yöpäivystys Åland', 'Hämeen Sähkötyö', 'Lääkintä Öljymäki', 'Räystäs & Pelti', 'Kärkkäisen Äänitys', 'Vihreä Pöytä Ky', 'Ruokapörssi 24', 'Mökkihuolto Länsi', 'Söderström Bygg', 'Tähti-Isännöinti'];
  const amount = () => `${random(3) ? random(90) + 1 + ' ' : ''}${String(random(900) + 100)},${String(random(100)).padStart(2, '0')}`;
  const invoices = () => [['Nro', 'Toimittaja', 'Eräpäivä', 'Tunnus', 'Veroton €', 'ALV %', 'Yhteensä €'], ...Array.from({ length: 26 }, () => [
    String(1000 + random(9000)), suppliers[random(suppliers.length)], `${random(28) + 1}.${random(12) + 1}.202${random(7)}`,
    `${'ABKLMPRS'[random(8)]}${random(90) + 10}-${random(900) + 100}/${random(9)}`, (random(8) ? '' : '-') + amount(), ['25,5', '14', '10', '0'][random(4)], amount()])];
  const looks = {
    office: { width: 1654, height: 2339, blur: 0.7, contrast: 0.93, noise: 16, quality: 0.75, paper: '#fbfaf7', skew: 0.35 },
    poor: { width: 900, height: 1273, blur: 0.6, contrast: 0.85, noise: 46, quality: 0.55, paper: '#f4f2ec', skew: 1 },
  };
  for (const look of Object.keys(looks)) for (const folder of ['pages', 'truth']) fs.mkdirSync(path.join(output, look, folder), { recursive: true });
  let made = 0;
  for (const [set, wanted] of [['fi-law', 10], ['mixed-notes', 6], ['go-docs', 4], ['table', 6]]) {
    const files = set === 'table' ? [] : sources(set, /\.(md|rst|txt)$/, 3000);
    for (let i = 0; i < wanted;) {
      const text = set === 'table' ? '' : withoutLinks(withoutFrontMatter(fs.readFileSync(files[random(files.length)], 'utf8')))
        .replace(/[*_`#]+/g, '').replace(/^\s*[|:-]+\s*$/gm, '').replace(/\\(?=[^\w\s])/g, '');
      const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
      const start = random(Math.ceil(lines.length / 2) || 1);
      const page = await browser.newPage({ viewport: SHEET, deviceScaleFactor: 2 });
      const size = [10, 11, 9.5, 10.5, 8.5][made % 5] * 150 / 72;
      await page.setContent(`<body style="margin:0;background:#fff"><div id=p style="font:${size}px/1.35 '${FONTS[made % 5]}';color:#111;width:1000px;padding:110px 120px;box-sizing:content-box"></div></body>`);
      const printed = set === 'table'
        ? await page.evaluate(({ rows, lined }) => {
          const table = document.createElement('table');
          table.style.cssText = 'border-collapse:collapse;width:100%';
          for (const row of rows) {
            const line = table.insertRow();
            for (const [k, value] of row.entries()) {
              const cell = line.insertCell();
              cell.textContent = value;
              cell.style.cssText = `padding:7px 9px;text-align:${k > 3 ? 'right' : 'left'};${lined ? 'border:1px solid #555' : ''}`;
            }
          }
          document.getElementById('p').append(table);
          return rows.map(row => row.join(' '));
        }, { rows: invoices(), lined: i % 2 === 0 })
        // Whole paragraphs only, as many as fit on the sheet.
        : await page.evaluate(lines => {
          const sheet = document.getElementById('p'), printed = [];
          for (const line of lines) {
            const paragraph = document.createElement('p');
            paragraph.style.margin = '0 0 9px';
            if (line.includes('|')) paragraph.style.whiteSpace = 'pre-wrap';
            paragraph.textContent = line.includes('|') ? line.split('|').map(cell => cell.trim()).filter(Boolean).join('    ') : line;
            sheet.append(paragraph);
            if (sheet.offsetHeight > 1754) { paragraph.remove(); break; }
            printed.push(paragraph.textContent);
          }
          return printed;
        }, lines.slice(start));
      const id = `${set}-${String(i).padStart(2, '0')}`, data = (await page.screenshot()).toString('base64');
      await page.close();
      // Too little for a page: another passage takes its place.
      if (printed.join(' ').split(/\s+/).length < 80) continue;
      for (const [look, settings] of Object.entries(looks)) {
        const url = await scanned(browser, data, { ...settings, angle: [0.6, -0.8, 0.3, 1.1][made % 4] * settings.skew, noiseSeed: 7 });
        const sheet = await browser.newPage();
        await sheet.setContent(`<body style="margin:0"><img src="${url}" style="display:block;width:210mm;height:296.5mm"></body>`);
        await sheet.pdf({ path: path.join(output, look, 'pages', `${id}.pdf`), width: '210mm', height: '297mm', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
        await sheet.close();
        fs.writeFileSync(path.join(output, look, 'truth', `${id}.txt`), printed.join('\n'));
      }
      made++;
      i++;
    }
  }
  return made * 2;
}

/** The paragraphs of a document that are long enough to wrap and hold no code or addresses. */
const paragraphsOf = file => withoutFrontMatter(fs.readFileSync(file, 'utf8')).replace(/```[\s\S]*?```/g, '').split(/\n\s*\n/)
  .map(text => withoutLinks(text.replace(/\s+/g, ' ')).replace(/[*_`#|]+/g, '').trim())
  .filter(text => text.length > 160 && text.length < 900 && !/[{}]|https?:/.test(text));

/** The printed lines of running text, column by column, read from the browser's own layout. A word broken at a hyphen is two pieces. */
function printedLines() {
  const column = document.getElementById('c').getBoundingClientRect(), lines = [];
  let last;
  for (const paragraph of document.querySelectorAll('#c p')) {
    const walker = document.createTreeWalker(paragraph, 4);
    for (let node; (node = walker.nextNode());) for (const word of node.data.matchAll(/\S+/g)) {
      for (let from = word.index, end = from + word[0].length; from < end;) {
        const range = document.createRange();
        let to = end, box;
        for (;; to--) {
          range.setStart(node, from);
          range.setEnd(node, to);
          const boxes = [...range.getClientRects()].filter(({ width }) => width > 0);
          box = boxes[0];
          if (boxes.length < 2 || Math.abs(boxes.at(-1).y - box.y) < 3 && boxes.at(-1).x >= box.x) break;
        }
        if (!box || box.right > column.right + 2 || box.bottom > column.bottom + 2) return lines;
        const part = node.data.slice(from, to);
        if (last && Math.abs(last.y - box.y) < 3 && box.x > last.x) lines[lines.length - 1] += (from === word.index ? ' ' : '') + part;
        else lines.push(part);
        last = { y: box.y, x: box.x };
        from = to;
      }
    }
  }
  return lines;
}

/** A table of names, amounts, dates and words with what makes cells hard to tell apart: narrow gaps, empty cells, close lines, headings over several columns. */
function randomTable(random) {
  const pick = list => list[random(list.length)], between = (a, b) => a + random(b - a + 1);
  const names = ['Myynti', 'Hallinto', 'Tuotekehitys', 'Muut kulut', 'Korjaukset', 'Sähkö', 'Travel and lodging', 'Office supplies', 'Security', 'Cleaning services'];
  const heads = { number: ['2024', '2025', 'Budjetti', 'Toteuma', 'Ero', 'Kpl', 'Hinta', 'Total', 'Q1', 'Q2'], text: ['Tila', 'Owner', 'Yksikkö'], date: ['Eräpäivä', 'Due'] };
  const amount = () => String(random(10 ** between(1, 6))).replace(/\B(?=(\d{3})+$)/g, ' ') + (random(5) < 2 ? `,${between(10, 99)}` : '');
  const value = { name: () => pick(names), number: () => (random(7) ? '' : '-') + amount(), date: () => `${between(1, 28)}.${between(1, 12)}.202${between(3, 7)}`, text: () => pick(['valmis', 'kesken', 'Open', 'in review', 'Maija Virtanen', 'n/a', 'ei']) };
  const kinds = ['name', ...Array.from({ length: between(2, 6) }, () => ['number', 'number', 'number', 'text', 'date'][random(5)])];
  const empty = pick([0, 0, 10, 25]), rows = Array.from({ length: between(3, 12) }, () => kinds.map(kind => kind !== 'name' && random(100) < empty ? '' : value[kind]()));
  if (random(6)) rows.unshift(kinds.map(kind => kind === 'name' ? 'Erä' : pick(heads[kind])));
  if (!random(4)) rows.push(kinds.map(kind => kind === 'name' ? 'Yhteensä' : kind === 'number' && random(3) ? value.number() : ''));
  const align = kinds.map(kind => kind === 'number' && random(5) ? 'right' : random(6) ? 'left' : 'center'), over = kinds.length > 3 && random(3) ? between(1, kinds.length - 3) : 0;
  const line = (cells, style = '') => `<tr>${cells.map((cell, x) => `<td style="padding:0;white-space:nowrap;text-align:${align[x]};${style}">${cell}</td>`).join('')}</tr>`;
  const heading = over ? `<tr>${'<td></td>'.repeat(over)}<td colspan=2 style="padding:0;text-align:center">${pick(['Budjetti 2024', 'Toteuma 1–6/2025', 'Actual spending'])}</td></tr>` : '';
  const html = `<table style="border-collapse:separate;border-spacing:${between(9, 32) / 10}em 0;line-height:${between(10, 20) / 10};font-size:${between(8, 11) * 150 / 72}px;margin:0 0 48px">${heading}${rows.map(row => line(row, random(3) ? '' : 'border-bottom:1px solid #777')).join('')}</table>`;
  return { rows, html };
}

/** Pages whose order of reading or rows can go wrong. truth.json keeps the lines or rows of each. */
async function layouts(browser) {
  const random = randomNumbers(seed, 8);
  const law = sources('fi-law', /\.(md|txt)$/, 6000), go = sources('go-docs', /\.(md|txt)$/, 6000);
  const running = i => {
    const files = i % 2 ? go : law;
    for (;;) {
      const paragraphs = paragraphsOf(files[random(files.length)]);
      if (paragraphs.length > 12) return paragraphs.slice(random(paragraphs.length - 11));
    }
  };
  const date = year => `${random(28) + 1}.${random(12) + 1}.${year}`;
  const labels = ['Hakija', 'Osoite', 'Puhelin', 'Kiinteistötunnus', 'Rakennusvuosi', 'Kerrosala', 'Lämmitystapa', 'Hakemuksen päiväys', 'Käsittelijä', 'Päätösnumero', 'Maksu yhteensä', 'Voimassa asti'];
  const values = () => ['Mäkinen Päivi', 'Hämeentie 12 B 4', `040 551 2${random(900)}`, `091-${random(90) + 10}-${random(900) + 100}-${random(9) + 1}`, String(1950 + random(70)),
    `${random(400) + 60},${random(9)} m²`, 'Maalämpö', date(2026), 'Å. Lindström', `RL ${random(900) + 100}/2026`, `${random(9) + 1} ${random(900) + 100},${random(90) + 10} €`, date(2031)];
  const capital = text => text[0].toUpperCase() + text.slice(1);
  const author = () => `${['Virtanen', 'Lindström', 'Baker', 'Mäkelä', 'Schmidt', 'O\'Neill', 'Korhonen', 'Tanaka'][random(8)]} ${'AEHJKLMPST'[random(10)]}.`;
  const reference = text => `${Array.from({ length: random(3) + 1 }, author).join(', ')} (${1960 + random(65)}). ${text.split(' ').slice(0, 5 + random(9)).map(word => word.length > 3 ? capital(word) : word).join(' ').replace(/[.,;:]$/, '')}. ${
    ['Journal of Applied Systems', 'Lakimies', 'Annals of Research', 'Tekniikan Aikakausi'][random(4)]} ${random(90) + 1}(${random(12) + 1}): ${random(400) + 1}–${random(400) + 401}.`;
  const pages = [];
  for (let i = 0; i < 4; i++) for (const [group, columns] of [['two', 2], ['three', 3]]) pages.push({ id: `${group}-${i}`, columns, text: running(i).slice(0, 40), title: i % 2 ? 'Release notes and compatibility' : 'Ote säädöskokoelmasta', angle: [0, 0.8, -0.6, 0.3][i] });
  for (let i = 0; i < 4; i++) {
    const entries = values();
    pages.push({ id: `form-${i}`, form: labels.map((label, k) => [`${label}${i % 2 ? '' : ':'}`, entries[k]]), labelWidth: 200 + 90 * i, angle: [0, -0.7, 1.2, 0.4][i] });
  }
  for (let i = 0; i < 4; i++) pages.push({ id: `table-${i}`, lined: i < 2, angle: [0, 0.5, -0.9, 0.2][i], table: [['Kohta', 'Vaatimus', 'Raja', 'Vastuu'], ...running(i).slice(0, 9).map((text, k) =>
    [`${k + 1}.${random(9)}`, capital(text.slice(0, 60 + random(80)).replace(/\s\S*$/, '')), `${random(90) + 1},${random(9)} %`, ['Hallinto', 'Tuotanto', 'Turvallisuus'][random(3)]])] });
  for (const [name, turn] of [['right', 90], ['over', 180], ['left', 270]]) for (let i = 0; i < 3; i++) pages.push({ id: `${name}-${i}`, columns: 1, text: running(i).slice(0, 12), title: 'Liite 3', turn, angle: [0, 0.6, -0.8][i] });
  for (let i = 0; i < 4; i++) pages.push({ id: `skew-${i}`, columns: 1, text: running(i).slice(0, 12), title: 'Muistio', angle: [2, -2.5, 3, -3][i] });
  for (let i = 0; i < 12; i++) pages.push({ id: `cells-${i}`, grids: Array.from({ length: 3 }, () => randomTable(random)), angle: [0, 0.4, -0.7, 1.1][i % 4] });
  // Last, so that a seed makes the same pages of the kinds above as before these were added.
  for (let i = 0; i < 4; i++) pages.push({ id: `close-${i}`, columns: 2, gap: 12 + 3 * i, text: running(i).slice(0, 40), title: 'Tietosanakirja', angle: [0, 0.4, -0.5, 0.8][i] });
  for (let i = 0; i < 4; i++) pages.push({ id: `list-${i}`, columns: 2, gap: 20 + 6 * i, hanging: true, text: Array.from({ length: 60 }, () => reference(running(i)[0])), title: 'References', angle: [0, -0.4, 0.6, -0.8][i] });

  fs.mkdirSync(path.join(output, 'pages'), { recursive: true });
  const truth = {};
  for (const [k, { id, columns, gap = 34, hanging, text, title, form, labelWidth, table, lined, grids, turn = 0, angle }] of pages.entries()) {
    const page = await browser.newPage({ viewport: SHEET, deviceScaleFactor: 2 });
    const size = (columns === 3 ? 8.5 : columns === 2 ? 9.5 : 10.5) * 150 / 72;
    const body = text ? `<h1 style="font-size:1.5em;margin:0 0 18px">${title}</h1><div id=c style="column-count:${columns};column-gap:${gap}px;column-fill:auto;height:1400px;overflow:hidden;text-align:${columns > 1 ? 'justify' : 'left'}">${text.map(part => `<p style="margin:0 0 ${hanging ? '3px;padding-left:1.4em;text-indent:-1.4em' : '9px'}">${escaped(part)}</p>`).join('')}</div>`
      : form ? `<h1 style="font-size:1.4em">Hakemuslomake</h1>${form.map(([label, value]) => `<div style="margin:0 0 16px;white-space:nowrap"><span style="display:inline-block;width:${labelWidth}px">${label}</span><span>${escaped(value)}</span></div>`).join('')}`
      : grids ? grids.map(({ html }) => html).join('')
        : `<table style="border-collapse:collapse;width:100%">${table.map(row => `<tr>${row.map((cell, j) => `<td style="padding:7px 12px;vertical-align:top;${lined ? 'border:1px solid #666;' : ''}${j === 1 ? 'width:52%' : ''}">${escaped(cell)}</td>`).join('')}</tr>`).join('')}</table>`;
    await page.setContent(`<body style="margin:0;background:#fff;font:${size}px/1.32 '${FONTS[(k + 2) % 5]}';color:#111"><div id=p style="width:1000px;padding:110px 120px">${body}</div></body>`);
    if (grids) await page.evaluate(() => { for (const table of document.querySelectorAll('table')) table.style.zoom = Math.min(1, 1000 / table.offsetWidth); });
    truth[id] = text ? await page.evaluate(printedLines) : form ? form.map(row => row.join(' ')) : grids ? grids.flatMap(({ rows }) => rows) : table;
    const data = (await page.screenshot({ clip: { x: 0, y: 0, ...SHEET } })).toString('base64');
    await page.close();
    const url = await scanned(browser, data, { ...SCAN, angle, turn });
    fs.writeFileSync(path.join(output, 'pages', `${id}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  }
  fs.writeFileSync(path.join(output, 'truth.json'), `${JSON.stringify(truth, null, 1)}\n`);
  return pages.length;
}

/** Lines that a search must find as they are printed. */
const SIGNS = {
  signs: ['Hinta 1 234 567,89 € (sis. alv 25,5 %)', 'Lämpötila -12,5 °C … +40 °C, ±0,5 °C', 'Paino ≤ 25 kg ja ≥ 5 kg, noin ≈ 12 kg', 'Pinta-ala 120 m² ja tilavuus 45 m³', '© 2026 Yritys Oy, Tuote® ja Merkki™',
    'Vastus 4,7 kΩ, virta 250 µA, 3 × 400 V', 'Alennus £50, $20 tai 15 %', '• ensimmäinen kohta', '– toinen kohta', 'A → B → C', 'Koko 10 × 15 cm, ½ litraa', 'Katso kohta 3.2.1 & liite *', '"Lainaus" ja \'toinen\' sekä ”kolmas”',
    'Osuus 3/4 eli 75 %', 'nro 12345-B, tunnus #4711', '§ 12 ja 14 §, lain 7 §:n mukaan', 'Raja 10 mg/l tai 0,1 mol/l', '1) ensin 2) sitten'],
  code: ['const total = items.length;', 'if (a != b && c >= 10) { return x; }', 'SELECT id, name FROM users WHERE age > 18;', 'C:\\Users\\Matti\\Documents\\raportti.docx', '/etc/nginx/conf.d/default.conf', 'https://example.com/api/v2/items?id=42&lang=fi',
    'matti.virtanen@example.com', 'MAX_RETRY_COUNT=5', '--output-dir ./build', '<div class="main">', '"timeout": 30000,', 'user_name, first-name, lastName', 'npm install --save-dev typescript', 'kubectl get pods -n kube-system',
    'The API and its APIs use ASCII, a CLI and a GUI', 'KPI, AI, IT, ISO, IBAN, XII, VII, III, II ja IV'],
  numbers: ['24.12.2026 klo 16.30', '2026-12-24T16:30:00Z', '1.1.–31.12.2026', '+358 40 123 4567', 'FI21 1234 5600 0007 85', 'Y-tunnus 1234567-8', '-252,52 € ja (1 200,00)', '0,001 – 0,010 mm', '12 000 000 kWh', 'versio 10.0.26100.4652',
    'IP 192.168.1.254/24', 'klo 8.00–16.15', '5 l/min, 200 l ja 1,5 l', '99,95 %', 'ISO 9001:2015, EN 13501-1', '10-15 kpl, 3-5 vrk', 'B2B, 4G, H2O, CO2', 'M8x40, Ø 12 mm'],
  names: ['Åke Öhman, Älvsbyn', 'Žižek, Škoda, Dvořák', 'Müller, Groß, Café', 'Søren Kierkegaard, Bjørk', 'Jõgeva, Tõnis', 'François, naïve, São Paulo', 'O\'Brien, McDonald', 'Anna-Liisa Mäki-Petäjä', 'KÄYTTÖOHJE JA TAKUU', 'Oy Yhtiö Ab, Ltd., GmbH',
    'WiFi, iPhone, eBay, macOS', 'YouTube, PostgreSQL, Node.js', 'Hyvää yötä, älä sano', 'Lisätietoja: ks. liite 2', 'www.yritys.fi'],
};

/** The lines above under a letter-spaced heading, a page for each group and font. lines.json lists them for score-pages.mjs. */
async function signs(browser) {
  fs.mkdirSync(path.join(output, 'pages'), { recursive: true });
  const truth = {};
  for (const [group, lines] of Object.entries(SIGNS)) for (const [k, font] of FONTS.entries()) {
    const page = await browser.newPage({ viewport: SHEET, deviceScaleFactor: 2 });
    await page.setContent(`<body style="margin:0;background:#fff;font:22px/1.3 '${font}';color:#111"><div style="padding:110px 120px"><h1 style="font-size:1.3em;letter-spacing:.4em">PÖYTÄKIRJA</h1>${lines.map(line => `<p style="margin:0 0 34px">${escaped(line)}</p>`).join('')}</div></body>`);
    const data = (await page.screenshot({ clip: { x: 0, y: 0, ...SHEET } })).toString('base64');
    await page.close();
    const url = await scanned(browser, data, { ...SCAN, angle: [0, 0.5, -0.4, 0.8, -0.7][k] });
    fs.writeFileSync(path.join(output, 'pages', `${group}-${k}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    truth[`${group}-${k}`] = { strings: ['PÖYTÄKIRJA', ...lines] };
  }
  fs.writeFileSync(path.join(output, 'lines.json'), `${JSON.stringify(truth, null, 1)}\n`);
  return Object.keys(truth).length;
}

const browser = await chromium.launch();
try { console.log(`${await { scans, layouts, signs }[kind](browser)} pages in ${output}`); } finally { await browser.close(); }
