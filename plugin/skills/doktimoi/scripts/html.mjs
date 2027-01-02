import Turndown from 'turndown';
import { codeBlock } from './code.mjs';
import { utf8 } from './extraction.mjs';

export function listLabel(number, type) {
  if (number < 1n) return String(number);
  if (type === 'a' || type === 'A') {
    let label = '';
    while (number) { number--; label = String.fromCharCode(65 + Number(number % 26n)) + label; number /= 26n; }
    return type === 'a' ? label.toLowerCase() : label;
  }
  if ((type === 'i' || type === 'I') && number <= 3999n) {
    let label = '';
    for (const [value, symbol] of [[1000n, 'M'], [900n, 'CM'], [500n, 'D'], [400n, 'CD'], [100n, 'C'], [90n, 'XC'], [50n, 'L'], [40n, 'XL'], [10n, 'X'], [9n, 'IX'], [5n, 'V'], [4n, 'IV'], [1n, 'I']]) {
      while (number >= value) { label += symbol; number -= value; }
    }
    return type === 'i' ? label.toLowerCase() : label;
  }
  return String(number);
}

/** The code of a table whose rows hold line numbers and code, or null for any other table. */
function numberedCode(table) {
  const rows = Array.from(table.querySelectorAll('tr'));
  if (!rows.length || !table.querySelector('pre, code')) return null;
  const parts = rows.map(row => {
    const cells = Array.from(row.children);
    return cells.length === 2 && /^[\d\s]*$/.test(cells[0].textContent) && cells[1].querySelector('pre, code') || cells[1]?.closest('pre, code') ? cells[1].textContent.replace(/\n$/, '') : null;
  });
  return parts.includes(null) || !/\d/.test(rows[0].children[0].textContent) ? null : parts.join('\n');
}

/** Runs a conversion that walks nested elements; too many levels for the call stack become an error about the document. */
export function withinStack(format, run) {
  try { return run(); } catch (error) {
    if (!(error instanceof RangeError && /call stack/i.test(error.message))) throw error;
    throw new Error(`Invalid ${format}: elements are nested too deeply to read`, { cause: error });
  }
}

// Parse static HTML without running scripts or loading linked resources. `title: false` drops the
// <title> element, which in EPUB chapters usually repeats the book title. `images` are the addresses of its pictures.
export function html(buffer, { title = true } = {}) {
  const converter = new Turndown({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
  converter.remove(['script', 'style', 'template', ...(title ? [] : ['title'])]);
  if (title) converter.addRule('title', { filter: 'title', replacement: content => `\n\n# ${content}\n\n` });
  converter.addRule('deleted', { filter: ['del', 's', 'strike'], replacement: content => `~~${content}~~` });
  converter.addRule('script-position', {
    filter: ['sup', 'sub'],
    replacement: (content, node) => `<${node.nodeName.toLowerCase()}>${content}</${node.nodeName.toLowerCase()}>`,
  });
  converter.addRule('math', { filter: 'math', replacement: (_, node) => node.outerHTML });
  converter.addRule('bare-pre', {
    filter: node => node.nodeName === 'PRE' && node.firstChild?.nodeName !== 'CODE',
    replacement: (_, node) => codeBlock(node.textContent),
  });
  const ordinals = new WeakMap(), images = [];
  const integer = value => /^[+-]?\d+$/.test(value?.trim() || '') ? BigInt(value.trim()) : null;
  converter.addRule('ordered-item', {
    filter: node => node.nodeName === 'LI' && node.parentNode.nodeName === 'OL',
    replacement: (content, node) => {
      if (!ordinals.has(node)) {
        const list = node.parentNode, items = Array.from(list.children).filter(child => child.nodeName === 'LI');
        const step = list.hasAttribute('reversed') ? -1n : 1n;
        let number = integer(list.getAttribute('start')) ?? (step < 0n ? BigInt(items.length) : 1n);
        for (const item of items) {
          number = integer(item.getAttribute('value')) ?? number;
          ordinals.set(item, number); number += step;
        }
      }
      const prefix = `${listLabel(ordinals.get(node), node.getAttribute('type') || node.parentNode.getAttribute('type'))}. `;
      return prefix + content.replace(/^\n+|\n+$/g, '').replace(/\n/g, '\n' + ' '.repeat(prefix.length)) + '\n';
    },
  });
  converter.addRule('checkbox', {
    filter: node => node.nodeName === 'INPUT' && node.type === 'checkbox',
    replacement: (_, node) => node.hasAttribute('checked') ? '[x] ' : '[ ] ',
  });
  // HTML tables need not have headers; keep cell boundaries and merged-cell metadata.
  converter.addRule('cell', {
    filter: ['td', 'th'],
    replacement: (content, node) => {
      const spans = ['rowspan', 'colspan'].filter(key => node.hasAttribute(key))
        .map(key => `${key}=${node.getAttribute(key)}`).join(' ');
      return ` ${node.nodeName === 'TH' ? 'header' : 'cell'}${spans ? `(${spans})` : ''}=${JSON.stringify(content.trim())}`;
    },
  });
  converter.addRule('row', { filter: 'tr', replacement: content => `\nrow:${content}\n` });
  converter.addRule('table-section', { filter: ['thead', 'tbody', 'tfoot'], replacement: content => content });
  converter.addRule('table', { filter: 'table', replacement: content => `\n\n${content.trim().replace(/\n+/g, '\n')}\n\n` });
  // A table whose first row names its columns becomes a pipe table, as in Word files: a row found in the middle is
  // then shown under those names. Tables with merged cells keep the form above, which tells where they reach.
  const heads = new WeakMap();
  const named = node => {
    for (; node && node.nodeName !== 'TABLE'; node = node.parentNode);
    if (!node) return null;
    if (!heads.has(node)) {
      const first = node.querySelector('tr');
      heads.set(node, first?.children.length > 1 && Array.from(first.children).every(cell => cell.nodeName === 'TH') && !node.querySelector('table, [rowspan], [colspan], pre') ? first : null);
    }
    return heads.get(node);
  };
  converter.addRule('named-cell', { filter: node => /^T[DH]$/.test(node.nodeName) && named(node), replacement: content => ` ${content.trim().replace(/\s*\n+\s*/g, ' ').replace(/\|/g, '\\|')} |` });
  converter.addRule('named-row', { filter: node => node.nodeName === 'TR' && named(node), replacement: (content, node) => `\n|${content}${named(node) === node ? `\n|${' --- |'.repeat(node.children.length)}` : ''}\n` });
  // Highlighters set line numbers beside the code in a table of its own; the numbers are not text.
  converter.addRule('numbered-code', {
    filter: node => node.nodeName === 'TABLE' && !node.querySelector('table') && numberedCode(node) !== null,
    replacement: (_, node) => codeBlock(numberedCode(node)),
  });
  converter.addRule('image', {
    filter: 'img',
    replacement: (_, node) => {
      const src = node.getAttribute('src') || '';
      images.push(src);
      return `[image: ${JSON.stringify(node.getAttribute('alt') || '')}; ${/^data:/i.test(src) ? 'embedded data' : JSON.stringify(src)}]`;
    },
  });
  return {
    text: withinStack('HTML', () => converter.turndown(utf8(buffer))), images,
    warnings: ['HTML: static UTF-8 text only; scripts/styles are excluded. Linked/embedded images, frames, CSS visibility and dynamic content require original-page inspection; no resources are fetched. Citations use extracted lines, not HTML source lines.'],
  };
}
