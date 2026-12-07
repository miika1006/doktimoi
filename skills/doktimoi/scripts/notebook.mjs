import { chunkMarkdown } from './sources.mjs';
import { chunkBlocks, scanBlocks } from './markup.mjs';
import { html } from './html.mjs';
import { utf8 } from './extraction.mjs';

// shortcut: one cell's indexed output stops at this many characters, so a logging loop cannot flood
// the index; raise it if notebooks with long, meaningful printed tables appear.
const MAX_OUTPUT = 100_000;
const ANSI = /\u001b\[[0-9;?]*[ -/]*[@-~]/g;
// IPython's plain-text stand-in for a rich object says nothing about its content.
const PLACEHOLDER = /^<(?:[\w.]+ object(?: at 0x[\da-f]+)?|Figure size [^>]*)>$/i;
const joined = value => Array.isArray(value) ? value.join('') : typeof value === 'string' ? value : '';
const lineBlocks = text => scanBlocks(text.split('\n'));

/** Renders a code cell's saved outputs as text; images and other binary outputs leave a note instead. */
function outputs(cell, skipped) {
  const parts = [];
  let fromHtml = false;
  for (const output of Array.isArray(cell.outputs) ? cell.outputs : []) {
    const type = output?.output_type;
    if (type === 'stream') {
      parts.push((output.name === 'stderr' ? '[stderr]\n' : '') + joined(output.text));
    } else if (type === 'error' || type === 'pyerr') {
      const trace = (Array.isArray(output.traceback) ? output.traceback : []).join('\n').replace(ANSI, '');
      const summary = `${output.ename}: ${output.evalue}`;
      // Python tracebacks already end with the summary line.
      parts.push(trace.trimEnd().endsWith(summary) ? trace : [summary, trace].filter(Boolean).join('\n'));
    } else if (['execute_result', 'display_data', 'update_display_data', 'pyout'].includes(type)) {
      // nbformat 3 kept representations on the output itself under short names.
      const data = output.data ?? { 'text/plain': output.text, 'text/html': output.html, 'text/markdown': output.markdown, 'text/latex': output.latex,
        ...Object.fromEntries(['png', 'jpeg', 'svg', 'pdf'].filter(key => output[key]).map(key => [`image/${key}`, output[key]])) };
      const plain = joined(data['text/plain']).replace(ANSI, '');
      const rich = joined(data['text/markdown']) || (!PLACEHOLDER.test(plain.trim()) && plain) || '';
      const markup = !rich && joined(data['text/html']);
      if (markup) fromHtml = true;
      const text = rich || (markup && html(Buffer.from(markup)).text) || joined(data['text/latex']) ||
        (data['application/json'] !== undefined ? JSON.stringify(data['application/json'], null, 2) : '');
      const binary = Object.keys(data).filter(key => data[key] != null && /^(?:image|video|audio)\/|^application\/(?:pdf|octet-stream|vnd\.)/.test(key));
      for (const key of binary) skipped.push(key);
      parts.push([text, ...binary.map(key => `[${key} output not indexed; open the notebook to inspect it]`)].filter(Boolean).join('\n'));
    }
  }
  return { text: parts.filter(part => part.trim()).join('\n').replace(/\r\n?/g, '\n'), fromHtml };
}

/**
 * Converts a Jupyter notebook to chunks per cell in notebook order: markdown cells by their
 * headings, code and raw cells as their exact source, and saved text outputs. Locations name the
 * 1-based cell: `cell:N:lines:a-b` for its source, `cell:N:output-lines:a-b` for its outputs.
 * Markdown headings stay open over the following cells, so code inherits its section.
 */
export function notebook(source, buffer) {
  let data;
  try { data = JSON.parse(utf8(buffer)); } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new Error(`Invalid notebook: ${error.message}`, { cause: error });
  }
  const cells = Array.isArray(data?.cells) ? data.cells : Array.isArray(data?.worksheets) ? data.worksheets.flatMap(sheet => sheet?.cells ?? []) : null;
  if (!cells) throw new Error('Invalid notebook: no cells list');
  const chunks = [], skipped = [], warnings = [], truncated = [], titles = [];
  const skippedCells = new Set();
  let converted = false;
  for (const [index, cell] of cells.entries()) {
    const number = index + 1, location = `cell:${number}`;
    if (!cell || typeof cell !== 'object') throw new Error(`Invalid notebook: cell ${number} is not an object`);
    const text = joined(cell.source ?? cell.input).replace(/\r\n?/g, '\n');
    const heading = () => titles.filter(Boolean).join(' > ');
    if (cell.cell_type === 'markdown') {
      chunks.push(...chunkMarkdown(text, source, `${location}:lines`, titles));
      // Images pasted into a markdown cell are stored as attachments.
      const attached = Object.values(cell.attachments ?? {}).flatMap(item => Object.keys(item ?? {}));
      if (attached.length) { skipped.push(...attached); skippedCells.add(number); }
    }
    else if (cell.cell_type === 'heading' && text.trim()) {
      const level = Math.min(Math.max(Number.parseInt(cell.level, 10) || 1, 1), 6);
      chunks.push(...chunkBlocks(text, source, [{ start: 1, end: text.trimEnd().split('\n').length, depth: level, title: text.trim() }], { location: `${location}:lines`, titles }));
    } else if (text.trim()) chunks.push(...chunkBlocks(text, source, lineBlocks(text), { location: `${location}:lines`, heading: heading(), split: true }));
    if (cell.cell_type !== 'code') continue;
    const before = skipped.length;
    let { text: output, fromHtml } = outputs(cell, skipped);
    converted ||= fromHtml;
    if (skipped.length > before) skippedCells.add(number);
    if (output.length > MAX_OUTPUT) { output = output.slice(0, MAX_OUTPUT); truncated.push(number); }
    if (output.trim()) chunks.push(...chunkBlocks(output, source, lineBlocks(output), { location: `${location}:output-lines`, heading: heading(), split: true }));
  }
  warnings.push('Jupyter: cells are indexed in notebook order with their saved outputs; code is not run, so outputs may be stale.');
  if (skipped.length) warnings.push(`Jupyter: ${skipped.length} image or binary output${skipped.length > 1 ? 's' : ''} not indexed (cell${skippedCells.size > 1 ? 's' : ''} ${[...skippedCells].join(', ')}); inspect the notebook for charts and figures.`);
  if (converted) warnings.push('Jupyter: HTML outputs are indexed as converted text; their layout may need the notebook.');
  if (truncated.length) warnings.push(`Jupyter: output of cell${truncated.length > 1 ? 's' : ''} ${truncated.join(', ')} indexed only up to ${MAX_OUTPUT} characters.`);
  return { chunks, warnings };
}
