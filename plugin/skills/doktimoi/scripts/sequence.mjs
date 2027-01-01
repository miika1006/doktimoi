// Reads diagrams written for SequenceDiagram.org: its `.sduml` and `.txt` files, and the source its SVG export
// carries. A message names its ends by short aliases declared elsewhere, so each line shows the names a reader of
// the drawing sees. Lines keep their numbers: a citation points to the source line.
import { decode } from './extraction.mjs';

const COMMENT = /^\s*(?:#|\/\/)/;
const MODE = /^\s*@(sequence|architecture)\s*$/;
// Message ends with an optional delay, `->`, `-->>`, `<-`, `-x`, `->*` and a style in brackets: A-[#red;3]->(5)B:text
const SEQUENCE_ARROW = /^\s*[^:]*?(?:(?:<{1,2}|x)(?:#\w+)?(?:\u2236\d+)?)?-{1,2}(?:\[[^\]]*\]|(?:#\w+)?(?:\u2236\d+)?)?-?(?:>{1,2}|x)?\*?[^:]*:/;
const ARROW = /<-|->|-x|x-|-\[|-#|\u2236/;
// An arrow may state its line width after a colon, as in A-#red:4>B:text. Another sign of the same length stands for
// that colon while the line is taken apart, so that the first colon left starts the text.
const WIDTH = /((?:<{1,2}|x|-{1,2})(?:#\w+)?):(?=\d+[->x])/;
const masked = line => line.replace(WIDTH, '$1\u2236');
const STATEMENT = new RegExp(`^\\s*(?:${[
  'title\\s', '(?:r?participant|actor|boundary|control|database|entity|icon|image|materialdesignicons|fontawesome\\w*)\\s', 'participantgroup\\b', 'bottomparticipants\\b',
  '(?:note|a?box|rbox|aboxright|aboxleft|ref|state)\\s+(?:over|left of|right of)\\s', '==.*==', '(?:create|destroy|destroyafter|destroysilent|activate|deactivate|deactivateafter)\\s', 'autoactivation\\s',
  'space\\b', '(?:alt|opt|loop|par|break|critical|seq|strict|neg|ignore|consider|assert|region|group|expandable[-+])(?:\\s|#|$)', 'else\\b', 'end\\s*$', 'frame\\b', 'autonumber\\b', 'linear\\b', 'parallel\\b',
  '\\w*style\\b', '\\w*spacing\\b', 'activecolor\\b', 'fontfamily\\b'].join('|')})`);
const OPENS = /^\s*(alt|opt|loop|par|break|critical|seq|strict|neg|ignore|consider|assert|region|group|expandable[-+]|participantgroup)(?=\s|#|$)(.*)$/;
// Fill, border, width and line style: #lightblue #green;3;dashed
const STYLE = /^(?:\s*#[\w#]+(?=[\s;:]|$)|\s*;[\d.]*(?:;\w+)?|;\w+)+/;
const TAGS = /<\/?(?:color|size|align|position|stroke|background|wordwrap|difference|sub|sup|link)(?::[^>]*)?>/g;

const NOTE = 'SequenceDiagram.org: indexed as text with participant names in place of their aliases; the diagram is not drawn, so its layout requires the original.';
const CHUNK = 1600;

/** The words of a label as the drawing shows them: its line breaks become spaces, its formatting goes. */
const label = text => text.replace(/\\n/g, ' ').replace(TAGS, '').replace(/\*\*|\+\+|~~|""|(?<![:\w])\/\/|\/\/(?!\w)/g, '').replace(/\s+/g, ' ').trim();

/**
 * Tells whether a text file is a SequenceDiagram.org diagram: it names its mode, or has a message arrow and
 * hardly a line that is not a statement. Prose with an arrow or two never passes.
 * @example isSequence('title Order\nShop->Stock:reserve') // true
 */
export function isSequence(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim() && !COMMENT.test(line));
  if (MODE.test(lines[0])) return true;
  const arrow = raw => {
    const line = masked(raw);
    // The ends of a message stand before its colon. Longer ones than this are rules of dashes, slow to match and no message.
    const colon = line.indexOf(':'), head = line.slice(0, colon).trim();
    return colon > 0 && head.length <= 200 && ARROW.test(head) && !/\s{2}|[.!?]\s/.test(head) && SEQUENCE_ARROW.test(`${head}:`);
  };
  const known = lines.filter(line => STATEMENT.test(line) || arrow(line));
  return lines.length >= 2 && lines.some(arrow) && known.length >= 0.9 * lines.length;
}

/**
 * The last quoted text of a statement and what stands between its keyword and that text, or [].
 * Found by position: one pattern for the whole line takes seconds on a few thousand spaces.
 * @example lastQuoted('icon queue orders "Orders"') // ['queue orders ', 'Orders']
 */
function lastQuoted(line) {
  const end = line.lastIndexOf('"'), start = end < 1 ? -1 : line.lastIndexOf('"', end - 1);
  const keyword = start < 0 ? null : /^\s*[a-z][\w+-]*\s+/.exec(line.slice(0, start));
  return keyword ? [line.slice(keyword[0].length, start), line.slice(start + 1, end)] : [];
}

/** Short names of participants and boxes, by the longer text that is displayed for them. */
function aliases(lines) {
  const names = new Map();
  for (const line of lines) {
    if (COMMENT.test(line)) continue;
    const [, first, id] = /"((?:[^"]|"")*)"\s+as\s+(.+)$/.exec(line) ?? [];
    const [before, second] = first === undefined ? lastQuoted(line) : [];
    // An icon's code point or name stands between the keyword and the id: icon queue orders "Orders".
    const plain = (id?.replace(/\s*(?:[#;{].*)?$/, '') ?? (/^\s*(?:icon|materialdesignicons|fontawesome\w*)\s/.test(line) ? before?.replace(/^\S+\s+/, '') : before))?.trim();
    const shown = label(first ?? second ?? '');
    if (plain && shown && shown !== plain && !names.has(plain)) names.set(plain, shown);
  }
  return names;
}

/** Puts displayed names in the place of aliases at the two ends of a message or in the list a note stands over. */
function named(raw, names, architecture) {
  if (!names.size || COMMENT.test(raw)) return raw;
  const line = masked(raw);
  const colon = line.indexOf(':');
  const head = colon < 0 ? line : line.slice(0, colon), rest = colon < 0 ? '' : raw.slice(colon);
  const over = /^(\s*(?:note|a?box|rbox|aboxright|aboxleft|ref|state)\s+(?:over|left of|right of)\s+)(.*)$/.exec(head);
  if (over && !architecture) return over[1] + over[2].split(',').map(part => part.replace(/^(\s*)(.*?)(\s*(?:[#;].*)?)$/, (_, pad, name, style) => pad + (names.get(name) ?? name) + style)).join(',').replace('\u2236', ':') + rest;
  // A connection of an architecture diagram may be a line without a head: api--db.
  if (!ARROW.test(head) && !(architecture && /--/.test(head)) || STATEMENT.test(line) && !SEQUENCE_ARROW.test(line)) return raw;
  let text = head;
  // The longest alias that fits an end: `api` must not match inside `api-gateway`.
  const known = [...names.keys()].sort((a, b) => b.length - a.length), side = '(?:\\s*\\([\\dneswl.]+\\))?\\s*';
  const literal = name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const name of known) {
    const start = new RegExp(`^(\\s*)${literal(name)}(?=${side}(?:<|x?-|x[#\\u2236]))`);
    if (start.test(text)) { text = text.replace(start, (_, pad) => pad + names.get(name)); break; }
  }
  const cut = Math.max(0, text.search(/(?:(?:<{1,2}|x)(?:#\w+)?(?:\u2236\d+)?)?-/));
  for (const name of known) {
    const end = new RegExp(`([->*)x\\]\\s])${literal(name)}(${side})$`);
    if (end.test(text.slice(cut))) { text = text.slice(0, cut) + text.slice(cut).replace(end, (_, mark, tail) => mark + names.get(name) + tail); break; }
  }
  return text.replace('\u2236', ':') + rest;
}

/**
 * Cuts a diagram to chunks of whole lines, headed by its title, divider and the fragments they start in.
 * @param {string} source path of the file
 * @param {string} text diagram source
 * @param {string} kind location kind; `lines` when the file is the source itself
 * @example sequence('order.sduml', 'participant "Payment service" as P\nShop->P:charge').chunks[0].text // '...\nShop->Payment service:charge'
 */
export function sequence(source, text, kind = 'lines') {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/), names = aliases(lines), chunks = [], stack = [];
  const architecture = MODE.exec(lines.find(line => line.trim() && !COMMENT.test(line)) ?? '')?.[1] === 'architecture';
  let title = '', divider = '', heading = '', group = [], first = 1, size = 0;
  const flush = last => {
    if (group.some(line => line.trim())) chunks.push({ source, location: `${kind}:${first}-${last}`, heading, text: group.join('\n') });
    group = [];
    size = 0;
  };
  title = label(lines.map(line => /^\s*title\s(.*)$/.exec(line)?.[1]).find(Boolean) ?? '');
  for (const [index, raw] of lines.entries()) {
    const shown = named(raw, names, architecture), line = COMMENT.test(raw) ? raw : shown.replace(/\\n/g, ' ').replace(TAGS, '');
    const split = architecture ? undefined : /^\s*==(.*)==/.exec(raw);
    if (split) { flush(index); divider = label(split[1]); }
    if (size + line.length > CHUNK) flush(index);
    if (!group.length) {
      first = index + 1;
      heading = [title || (architecture ? 'Architecture diagram' : 'Sequence diagram'), divider, ...stack].filter(Boolean).join(' > ');
    }
    group.push(line);
    size += line.length + 1;
    if (COMMENT.test(raw)) continue;
    if (architecture) {
      if (/\{\s*$/.test(raw)) stack.push(label(/"([^"]*)"/.exec(raw)?.[1] ?? raw.replace(/^\s*\S+\s+|\s*(?:[#;].*)?\{\s*$/g, '')));
      else if (/^\s*\}\s*$/.test(raw)) stack.pop();
      continue;
    }
    const open = OPENS.exec(raw), other = /^\s*else\b(.*)$/.exec(raw);
    const condition = text => label(text.replace(STYLE, ''));
    if (open) stack.push([open[1].replace(/[-+]$/, '').replace('participantgroup', 'group'), condition(open[2])].filter(Boolean).join(' '));
    else if (other && stack.length) stack[stack.length - 1] = ['else', condition(other[1])].filter(Boolean).join(' ');
    else if (/^\s*end\s*$/.test(raw)) stack.pop();
  }
  flush(lines.length);
  return { chunks, warnings: [NOTE] };
}

/** Reads a `.sduml` file. */
export const sequenceFile = (source, buffer) => sequence(source, decode(buffer));

/**
 * The diagram source an exported SVG carries, URL-encoded in the first description of the drawing, or undefined.
 * @example sourceOfSvg('A-%3EB%3Ainfo') // 'A->B:info'
 */
export function sourceOfSvg(description) {
  if (!description?.includes('%')) return;
  try {
    const text = decodeURIComponent(description);
    return isSequence(text) ? text : undefined;
  } catch { /* A description that only happens to hold a percent sign. */ }
}
