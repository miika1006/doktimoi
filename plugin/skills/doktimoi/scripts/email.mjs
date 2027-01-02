import { chunkBlocks, scanBlocks } from './markup.mjs';
import { html } from './html.mjs';

// Forwarded messages nest; deeper ones are listed like other attachments.
const MAX_DEPTH = 5;
const MAX_MULTIPARTS = 100;
const SHOWN_HEADERS = [['from', 'From'], ['to', 'To'], ['cc', 'Cc'], ['date', 'Date'], ['subject', 'Subject']];
const MESSAGE_HEADERS = new Set(['from', 'to', 'cc', 'subject', 'date', 'message-id', 'mime-version', 'received', 'return-path', 'content-type', 'sender', 'reply-to']);
const SIGNATURE = /^application\/(?:x-)?(?:pkcs7-signature|pgp-signature)$/;
const ENCRYPTED = /^(?:multipart\/encrypted|application\/(?:x-)?pkcs7-mime|application\/pgp-encrypted)$/;
const latin1 = buffer => buffer.toString('latin1');

/**
 * Decodes text in a declared charset. A label TextDecoder does not know, or bytes invalid in it,
 * fall back to UTF-8 or else Windows-1252 (which maps every byte) and add a note, so damaged text
 * is visible instead of silently lost. US-ASCII labels on 8-bit text usually hide UTF-8.
 */
function decodeText(bytes, charset, notes) {
  let label = String(charset ?? '').trim().replace(/^["']|["']$/g, '').toLowerCase();
  if (!label || /^(?:us-)?ascii$|^unknown|^x-unknown|^default$/.test(label)) label = 'utf-8';
  let decoder;
  try { decoder = new TextDecoder(label, { fatal: true }); } catch {
    notes.add(`unknown charset ${label.slice(0, 40)} decoded as UTF-8`);
    decoder = new TextDecoder('utf-8', { fatal: true });
    label = 'utf-8';
  }
  try { return decoder.decode(bytes); } catch {
    notes.add(`text invalid in ${label} decoded as Windows-1252`);
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

const ENCODED_WORD = /=\?([^?\s]+)\?([BbQq])\?([^?\s]*)\?=/g;
/** Decodes RFC 2047 encoded words; adjacent words in one charset join their bytes, as a character may span two. */
function decodeWords(value, notes) {
  const raw = decodeText(Buffer.from(value, 'latin1'), 'utf-8', notes);
  let result = '', last = 0, run = null;
  const flush = () => { if (run) result += decodeText(Buffer.concat(run.bytes), run.charset, notes); run = null; };
  for (const match of raw.matchAll(ENCODED_WORD)) {
    const between = raw.slice(last, match.index);
    if (!run || between.trim()) { flush(); result += between; }
    const charset = match[1].replace(/\*.*$/, '').toLowerCase();
    const bytes = /b/i.test(match[2]) ? Buffer.from(match[3], 'base64')
      : Buffer.from(match[3].replace(/_/g, ' ').replace(/=([\da-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))), 'latin1');
    if (run && run.charset !== charset) flush();
    run ??= { charset, bytes: [] };
    run.bytes.push(bytes);
    last = match.index + match[0].length;
  }
  flush();
  return (result + raw.slice(last)).replace(/\s+/g, ' ').trim();
}

/** Splits a header block into lowercase names and unfolded raw values; null when the block holds non-header lines. */
function parseHeaders(block) {
  const headers = [];
  for (const line of block.split(/\r?\n/)) {
    if (/^[ \t]/.test(line) && headers.length) { headers.at(-1).value += line.replace(/^[ \t]+/, ' '); continue; }
    const field = /^([!-9;-~]+)[ \t]*:[ \t]*(.*)$/.exec(line);
    if (!field) return null;
    headers.push({ name: field[1].toLowerCase(), value: field[2] });
  }
  return headers;
}

/** Splits an entity into headers and body at the first empty line; null when the header block is malformed. */
function entity(raw) {
  if (/^\r?\n/.test(raw)) return { headers: [], body: raw.replace(/^\r?\n/, '') };
  const end = /\r?\n\r?\n/.exec(raw);
  const block = end ? raw.slice(0, end.index) : raw.trimEnd();
  if (!block.trim()) return { headers: [], body: end ? raw.slice(end.index + end[0].length) : '' };
  const headers = parseHeaders(block);
  return headers && { headers, body: end ? raw.slice(end.index + end[0].length) : '' };
}

const header = (part, name) => part.headers.find(item => item.name === name)?.value;

/**
 * Parses a structured header such as Content-Type into its value and parameters, joining RFC 2231
 * continuations and decoding their charset; quoted values may also hold RFC 2047 words.
 * @example parameters('text/plain; charset="utf-8"') // { value: 'text/plain', params: { charset: 'utf-8' } }
 */
function parameters(value = '', notes) {
  const [, main = '', rest = ''] = /^([^;]*)(.*)$/s.exec(value);
  const pieces = new Map();
  for (const [, name, quoted, plain] of rest.matchAll(/;\s*([^=\s;]+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;]*))/g)) {
    const [, base, index, star] = /^(.*?)(?:\*(\d+))?(\*)?$/.exec(name.toLowerCase());
    const list = pieces.get(base) ?? [];
    list.push({ index: Number(index ?? 0), extended: index !== undefined || !!star, encoded: !!star, text: quoted !== undefined ? quoted.replace(/\\(.)/g, '$1') : plain.trim() });
    pieces.set(base, list);
  }
  const params = {};
  for (const [name, all] of pieces) {
    // Mailers send a plain fallback beside the RFC 2231 form of the same parameter.
    const list = all.some(piece => piece.extended) ? all.filter(piece => piece.extended) : all.slice(0, 1);
    list.sort((a, b) => a.index - b.index);
    let charset = 'utf-8';
    const bytes = list.map((piece, i) => {
      if (!piece.encoded) return Buffer.from(piece.text, 'latin1');
      let text = piece.text;
      if (i === 0) { const prefix = /^([^']*)'[^']*'(.*)$/s.exec(text); if (prefix) { charset = prefix[1] || charset; text = prefix[2]; } }
      return Buffer.from(text.replace(/%([\da-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))), 'latin1');
    });
    params[name] = list.some(piece => piece.encoded) ? decodeText(Buffer.concat(bytes), charset, notes) : decodeWords(latin1(Buffer.concat(bytes)), notes);
  }
  return { value: main.trim().toLowerCase(), params };
}

/** Parses a Content-Type, falling back to the context's default for a missing or malformed type. */
function contentType(part, fallback, notes) {
  const type = parameters(header(part, 'content-type') ?? fallback, notes);
  return /^[\w.+-]+\/[\w.+-]+$/.test(type.value) ? type : { ...type, value: fallback };
}

/** Undoes a Content-Transfer-Encoding; quoted-printable drops the trailing spaces transports may add. */
function decodeBody(raw, encoding = '') {
  const kind = encoding.trim().toLowerCase();
  if (kind === 'base64') return Buffer.from(raw.replace(/[^A-Za-z0-9+/=]/g, ''), 'base64');
  if (kind === 'quoted-printable') {
    return Buffer.from(raw.replace(/(?<![ \t])[ \t]+(?=\r?\n|$)/g, '').replace(/=\r?\n/g, '')
      .replace(/=([\da-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))), 'latin1');
  }
  return Buffer.from(raw, 'latin1');
}

const size = bytes => bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
const escaped = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Splits a multipart body at its boundary lines; `closed` is false when the closing delimiter is missing. */
function multipart(body, boundary) {
  const delimiter = new RegExp(`(?:^|\\r?\\n)--${escaped(boundary)}(--)?[ \\t]*(?=\\r?\\n|$)`, 'g');
  const parts = [];
  let start = -1, closed = false;
  for (const match of body.matchAll(delimiter)) {
    if (start >= 0) parts.push(body.slice(start, match.index));
    if (match[1]) { closed = true; break; }
    start = match.index + match[0].length;
    start += /^\r?\n/.exec(body.slice(start))?.[0].length ?? 0;
  }
  if (!closed && start >= 0) parts.push(body.slice(start));
  return { parts, closed };
}

/**
 * Renders one message: the From, To, Cc, Date and Subject headers, the text body (text/plain
 * preferred over HTML in alternatives), forwarded messages, then a list of attachments by name,
 * type and size. Collects notes about decoding problems and parts that were not extracted.
 */
function renderMessage(message, state, depth = 0) {
  const lines = [];
  for (const [name, label] of SHOWN_HEADERS) {
    const value = header(message, name);
    if (value !== undefined) lines.push(`${label}: ${decodeWords(value, state.notes)}`);
  }
  const texts = [], attachments = [], messages = [];
  function walk(part, defaultType = 'text/plain', level = 0) {
    const type = contentType(part, defaultType, state.notes);
    const disposition = parameters(header(part, 'content-disposition') ?? '', state.notes);
    const name = disposition.params.filename ?? type.params.name;
    const attached = disposition.value === 'attachment';
    if (type.value.startsWith('multipart/')) {
      if (!type.params.boundary) { state.notes.add('a multipart part has no boundary and was read as text'); texts.push(decodeText(decodeBody(part.body), 'utf-8', state.notes)); return; }
      if (level >= MAX_MULTIPARTS) { state.notes.add(`parts nested deeper than ${MAX_MULTIPARTS} levels were not indexed`); state.unextracted = true; return; }
      const { parts, closed } = multipart(part.body, type.params.boundary);
      if (!closed) state.notes.add('a multipart body ends without its closing boundary; the message may be truncated');
      const children = parts.map(raw => {
        const child = entity(raw);
        if (child) return child;
        state.notes.add('a MIME part without valid headers was read as plain text');
        return { headers: [], body: raw };
      });
      const childType = type.value === 'multipart/digest' ? 'message/rfc822' : 'text/plain';
      if (type.value === 'multipart/alternative') {
        // Alternatives repeat one content: plain text is its most literal form, else the last (richest) one.
        const plain = children.find(child => contentType(child, childType, state.notes).value === 'text/plain' &&
          decodeBody(child.body, header(child, 'content-transfer-encoding')).toString('latin1').trim());
        const chosen = plain ?? children.at(-1);
        if (chosen) walk(chosen, childType, level + 1);
      } else if (type.value === 'multipart/signed') {
        if (children[0]) walk(children[0], childType, level + 1);
      } else for (const child of children) walk(child, childType, level + 1);
      return;
    }
    if (ENCRYPTED.test(type.value)) {
      // S/MIME opaque signing also wraps the body in binary CMS data.
      state.notes.add('the message body is encrypted or S/MIME-wrapped and was not indexed');
      state.unextracted = true;
      return;
    }
    if (SIGNATURE.test(type.value)) return;
    const bytes = decodeBody(part.body, header(part, 'content-transfer-encoding'));
    if (/^message\/(?:rfc822|global)$/.test(type.value) && depth < MAX_DEPTH) {
      const nested = entity(latin1(bytes));
      if (nested?.headers.length) {
        messages.push(`---------- Attached message${name ? ` ${name}` : ''} ----------\n${renderMessage(nested, state, depth + 1)}`);
        return;
      }
    }
    const table = attached && /^text\/(?:csv|tab-separated-values)$/.test(type.value) && state.reads(name ?? '');
    const textual = !table && /^text\/(?:plain|markdown|x-markdown|csv|tab-separated-values)$/.test(type.value);
    if (textual || (type.value === 'text/html' && !attached)) {
      let text = decodeText(bytes, type.params.charset, state.notes);
      if (type.value === 'text/html') { text = html(Buffer.from(text), { title: false }).text; state.html = true; }
      texts.push(attached ? `---------- Attachment ${name ?? 'text'} (${type.value}) ----------\n${text}` : text);
      return;
    }
    const inline = type.value.startsWith('image/') && (disposition.value === 'inline' || (!attached && header(part, 'content-id') !== undefined));
    const id = header(part, 'content-id')?.replace(/^\s*<|>\s*$/g, '');
    state.listed++;
    attachments.push(`- ${name ?? id ?? '(unnamed)'} (${type.value || 'application/octet-stream'}, ${size(bytes.length)}${inline ? ', inline' : ''})`);
    if (inline) state.inline++;
    else if (state.reads(name ?? '')) state.files.push({ number: state.listed, name, bytes: table ? Buffer.from(decodeText(bytes, type.params.charset, state.notes)) : bytes });
    else state.attachments++;
  }
  walk(message);
  const body = texts.map(text => text.replace(/\r\n?/g, '\n').trim()).filter(Boolean).join('\n\n');
  // Attachments come before attached messages, so they are not read as the forwarded message's own.
  return [lines.join('\n'), body, attachments.length ? `Attachments:\n${attachments.join('\n')}` : '', ...messages].filter(Boolean).join('\n\n');
}

function messageWarnings(state, label) {
  return [`${label}: headers and text bodies are indexed; attachments are listed by name, type and size${state.files.length ? '' : ' but not extracted'}, and citations use extracted lines.`,
    ...(state.attachments ? [`${label}: ${state.attachments} attachment${state.attachments > 1 ? 's' : ''} not extracted; open the original for ${state.attachments > 1 ? 'their' : 'its'} content.`] : []),
    ...(state.inline ? [`${label}: ${state.inline} inline image${state.inline > 1 ? 's' : ''} not extracted.`] : []),
    ...(state.html ? [`${label}: HTML bodies are indexed as converted text.`] : []),
    ...[...state.notes].map(note => `${label}: ${note}.`)];
}

const newState = (reads = () => false) => ({ reads, files: [], listed: 0, notes: new Set(), attachments: 0, inline: 0, html: false, unextracted: false });
const subject = (message, notes) => decodeWords(header(message, 'subject') ?? '', notes);

/** Parses one RFC 5322 message, or null when its first lines are not message headers. */
function parseMessage(raw) {
  const message = entity(raw.replace(/^From [^\r\n]*\r?\n/, ''));
  return message?.headers.some(item => MESSAGE_HEADERS.has(item.name)) ? message : null;
}

/** Splits a rendered message into chunks of its paragraphs, each headed by the message subject. */
function messageChunks(source, text, location, heading) {
  return chunkBlocks(text, source, scanBlocks(text.split('\n')), { location, heading, split: true });
}

/**
 * Converts an .eml message to chunks located by `extracted-lines:a-b` of its rendering.
 * @param reads tells by its name whether the caller reads an attachment; those come back as `files`
 */
export function email(source, buffer, reads) {
  const message = parseMessage(latin1(buffer));
  if (!message) throw new Error('Invalid email: the file does not start with message headers');
  const state = newState(reads);
  const text = renderMessage(message, state);
  return { files: state.files, chunks: messageChunks(source, text, 'extracted-lines', subject(message, state.notes)), warnings: messageWarnings(state, 'Email'),
    ...((state.attachments || state.unextracted) && { unextracted: true }) };
}

/**
 * Converts an mbox mailbox to chunks per message, located by `message:N:extracted-lines:a-b`
 * with N counting messages from 1. Messages start at a "From " line at the start of the file or
 * after an empty line; mboxrd's ">From " escapes are undone. A part that is not a message is
 * reported and skipped.
 */
export function mbox(source, buffer) {
  const raw = latin1(buffer);
  if (!raw.startsWith('From ')) throw new Error('Invalid mbox: the file does not start with a "From " line');
  const state = newState(), chunks = [], skipped = [];
  const starts = [0, ...Array.from(raw.matchAll(/\r?\n\r?\n(?=From )/g), match => match.index + match[0].length)];
  for (const [index, start] of starts.entries()) {
    const number = index + 1;
    const message = parseMessage(raw.slice(start, starts[index + 1] ?? raw.length).replace(/^>(>*From )/gm, '$1'));
    if (!message) { skipped.push(number); continue; }
    chunks.push(...messageChunks(source, renderMessage(message, state), `message:${number}:extracted-lines`, subject(message, state.notes)));
  }
  if (!chunks.length) throw new Error('Invalid mbox: no message has readable headers');
  const warnings = messageWarnings(state, 'mbox');
  if (skipped.length) warnings.push(`mbox: message ${skipped.slice(0, 10).join(', ')}${skipped.length > 10 ? ' and others' : ''} had no readable headers; not indexed.`);
  return { chunks, warnings, ...((state.attachments || state.unextracted || skipped.length) && { unextracted: true }) };
}
