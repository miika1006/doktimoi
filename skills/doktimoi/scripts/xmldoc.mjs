import { tableCell } from './extraction.mjs';

// Document vocabularies recognized by namespace, document type or extension; any other XML (configuration,
// build files, data) stays unsupported, so `.xml` is never indexed by extension alone.
const NAMESPACES = { 'http://docbook.org/ns/docbook': 'DocBook', 'http://docs.oasis-open.org/legaldocml/ns/akn/3.0': 'Akoma Ntoso', 'http://www.akomantoso.org/2.0': 'Akoma Ntoso' };
export const xmlFormats = new Map([['.dita', 'DITA'], ['.ditamap', 'DITA'], ['.dbk', 'DocBook'], ['.docbook', 'DocBook']]);

/**
 * Names the document vocabulary of an XML file from its first bytes (the root element, its namespace
 * and the document type), or returns null for XML that is not a document.
 */
export function vocabulary(head, extension = '.xml') {
  const text = head.replace(/^﻿/, '').replace(/<!--[\s\S]*?(?:-->|$)/g, '').replace(/<\?[\s\S]*?\?>/g, '');
  const id = /<!DOCTYPE\s+[\w:.-]+\s+PUBLIC\s+["']([^"']*)["']/i.exec(text)?.[1] ?? '';
  const root = /<([\w.-]+:)?([\w.-]+)((?:\s+[^>]*)?)>/.exec(text.replace(/<!DOCTYPE[^>[]*(?:\[[\s\S]*?\])?\s*>/i, ''));
  if (!root) return null;
  const [, prefix = '', name, attributes] = root;
  const namespace = new RegExp(`\\sxmlns${prefix ? `:${prefix.slice(0, -1)}` : ''}\\s*=\\s*["']([^"']+)["']`).exec(attributes)?.[1];
  if (NAMESPACES[namespace]) return NAMESPACES[namespace];
  if (/DocBook/i.test(id)) return 'DocBook';
  if (/\bDITA\b/i.test(id) || /\sditaarch:DITAArchVersion=/.test(attributes)) return 'DITA';
  if (name === 'article' && (/JATS|NLM|Journal (?:Publishing|Archiving)/i.test(id) || /\sdtd-version=/.test(attributes) && /\sarticle-type=/.test(attributes))) return 'JATS';
  return xmlFormats.get(extension) ?? null;
}

const set = names => new Set(names.split(' '));
// Containers that head a section when they have a title; Akoma Ntoso units may have a number only.
const SECTIONS = set('book article chapter appendix preface part section sect1 sect2 sect3 sect4 sect5 simplesect refentry refsect1 refsect2 refsect3 refsection glossary bibliography colophon dedication acknowledgements partintro set reference ' +
  'topic concept task troubleshooting glossentry example map bookmap sec abstract trans-abstract app ack ref-list boxed-text ' +
  'body tome division subdivision subchapter subpart title subsection clause subclause paragraph subparagraph rule subrule proviso transitional preamble conclusions attachment judgmentBody introduction background arguments remedies motivation decision hcontainer level');
const HEADINGS = set('title heading subheading num label article-title titleabbrev subtitle');
const PARAGRAPHS = set('para simpara p shortdesc cmd stepresult stepxmp postreq prereq context result attribution statement disp-quote blockquote epigraph intro wrapUp alinea mixed-citation element-citation citation term glossterm glossdef def dt dd lines address');
const LISTS = set('itemizedlist orderedlist simplelist ul ol sl steps substeps steps-unordered choices list blockList procedure substeps variablelist glosslist def-list dl ref-list-items');
const ORDERED = set('orderedlist ol steps substeps procedure');
const ITEMS = set('listitem li sli step substep choice list-item item member varlistentry glossentry def-item dlentry ref point indent');
const TABLES = set('table informaltable simpletable properties');
const CODE = set('programlisting screen literallayout synopsis codeblock pre msgblock preformat code computeroutput-block');
const MEDIA = set('imagedata image graphic inline-graphic img');
const NOTES = set('footnote fn authorialNote');
const LINKS = set('link ulink xref ext-link uri ref a olink');
const ADMONITIONS = set('note tip caution warning important danger hazardstatement');
const SKIP = { DocBook: set('info indexterm remark annotation alt textobject'), DITA: set('prolog indexterm draft-comment required-cleanup data data-about titlealts related-links'),
  JATS: set('journal-meta article-categories title-group contrib-group aff author-notes pub-date volume issue fpage lpage elocation-id history permissions funding-group counts custom-meta-group self-uri related-article article-id kwd-group object-id processing-meta alt-text'),
  'Akoma Ntoso': set('meta') };
const ENTITIES = { nbsp: 160, ndash: 8211, mdash: 8212, hellip: 8230, lsquo: 8216, rsquo: 8217, ldquo: 8220, rdquo: 8221, copy: 169, reg: 174, trade: 8482, times: 215, deg: 176, euro: 8364 };
const attribute = (node, name) => Array.from(node.attributes ?? []).find(a => a.localName === name)?.value;
const children = node => Array.from(node.childNodes ?? []).filter(child => child.nodeType === 1);
const clean = text => text.replace(/[ \t\r\n]+/g, ' ').trim();
const hasText = node => Array.from(node.childNodes ?? []).some(child => (child.nodeType === 3 || child.nodeType === 4) && child.data.trim());

/**
 * Converts a DocBook, DITA, JATS or Akoma Ntoso document to Markdown by its own structure: titled
 * sections become headings (Akoma Ntoso numbers lead them), with paragraphs, lists, tables, code
 * and admonitions in order, and footnotes kept where they are cited. Metadata blocks are left out.
 * Includes, conrefs and entities from a DTD are not resolved, and referenced images are not OCRed.
 */
export async function xmldoc(source, buffer, kind) {
  const [{ parseXml }, { utf8 }] = await Promise.all([import('./archive.mjs'), import('./extraction.mjs')]);
  const text = buffer[0] === 0xff && buffer[1] === 0xfe ? new TextDecoder('utf-16le', { fatal: true }).decode(buffer)
    : buffer[0] === 0xfe && buffer[1] === 0xff ? new TextDecoder('utf-16be', { fatal: true }).decode(buffer) : utf8(buffer);
  // Documents written against a DTD use its common character entities; only these are known without it.
  const doc = parseXml(text.replace(/&([a-z]+);/g, (match, name) => ENTITIES[name] ? `&#${ENTITIES[name]};` : match));
  const skip = SKIP[kind], includes = [];
  let images = 0, conrefs = 0;
  function image(node) {
    images++;
    // DocBook keeps alternative text beside the image object, DITA and JATS inside the image element.
    const alt = attribute(node, 'alt') ?? children(node).find(child => child.localName === 'alt' || child.localName === 'alt-text')?.textContent
      ?? children(node.parentNode?.parentNode ?? {}).find(child => child.localName === 'textobject')?.textContent;
    return `[image: ${JSON.stringify(clean(alt ?? ''))}; ${JSON.stringify(attribute(node, 'fileref') ?? attribute(node, 'href') ?? attribute(node, 'src') ?? '')}]`;
  }
  function inline(node) {
    let out = '';
    for (const child of Array.from(node.childNodes ?? [])) {
      if (child.nodeType === 3 || child.nodeType === 4) { out += child.data.replace(/[ \t\r\n]+/g, ' '); continue; }
      if (child.nodeType !== 1 || skip.has(child.localName)) continue;
      const name = child.localName;
      if (attribute(child, 'conref')) conrefs++;
      if (name === 'include' && child.namespaceURI === 'http://www.w3.org/2001/XInclude') includes.push(attribute(child, 'href') ?? '');
      else if (NOTES.has(name)) out += ` [note: ${blocks(child, 0).join(' ')}]`;
      else if (MEDIA.has(name)) out += image(child);
      else if (LINKS.has(name)) {
        const href = attribute(child, 'href') ?? attribute(child, 'url'), label = clean(inline(child));
        out += href && /^(?:https?|mailto):/i.test(href) ? (label && label !== href ? `[${label}](${href})` : href) : label;
      } else if (LISTS.has(name) || TABLES.has(name) || CODE.has(name) && children(child).length === 0 && /\n/.test(child.textContent)) out += ` ${blocks({ childNodes: [child] }, 0).join(' ')} `;
      else out += inline(child);
    }
    return out;
  }
  // A paragraph may hold lists, tables or code blocks between runs of text.
  function paragraph(node) {
    const out = [];
    let run = '';
    for (const child of Array.from(node.childNodes ?? [])) {
      if (child.nodeType === 1 && (LISTS.has(child.localName) || TABLES.has(child.localName) || CODE.has(child.localName) && /\n/.test(child.textContent))) {
        out.push(clean(run), ...blocks({ childNodes: [child] }, 0));
        run = '';
      } else run += inline({ childNodes: [child] });
    }
    return [...out, clean(run)].filter(Boolean);
  }
  // Akoma Ntoso uses <title> and <paragraph> as numbered units; the other vocabularies use them as text.
  const section = node => node.localName && SECTIONS.has(node.localName) && (kind === 'Akoma Ntoso' || !/^(?:title|paragraph)$/.test(node.localName));
  const titled = node => node.localName === 'title' && kind !== 'Akoma Ntoso' || node.localName === 'heading' || node.localName === 'article-title';
  function heading(node) {
    const own = children(node), info = own.find(child => child.localName === 'info');
    let title = [...own, ...(info ? children(info) : [])].find(titled);
    if (kind === 'JATS' && node === doc.documentElement) title = doc.getElementsByTagName('article-title')[0];
    const label = own.find(child => child.localName === 'num' || child.localName === 'label');
    return [label && clean(inline(label)), title && clean(inline(title))].filter(Boolean).join(' ') || (node.localName === 'abstract' ? 'Abstract' : '');
  }
  // Elements holding text directly are paragraphs (which may embed lists or tables); others hold blocks.
  function content(node, depth) { return hasText(node) ? paragraph(node) : blocks(node, depth); }
  function list(node, depth) {
    const ordered = ORDERED.has(node.localName) || /^(?:order|alpha|roman)/.test(attribute(node, 'list-type') ?? '');
    const lines = [];
    let number = 0;
    for (const item of children(node).filter(child => ITEMS.has(child.localName))) {
      const marker = ordered ? `${++number}. ` : '- ';
      const body = item.localName === 'varlistentry' || item.localName === 'dlentry' || item.localName === 'def-item' || item.localName === 'glossentry'
        ? children(item).flatMap(child => /^(?:term|dt|glossterm)$/.test(child.localName) ? [clean(inline(child))] : blocks({ childNodes: [child] }, depth)).filter(Boolean)
        : content(item, depth);
      body.forEach((block, i) => lines.push(`${i ? ' '.repeat(marker.length) : marker}${block.replace(/\n/g, `\n${' '.repeat(marker.length)}`)}`));
    }
    return lines.length ? [lines.join('\n')] : [];
  }
  function table(node) {
    const rows = elements(node, /^(?:row|tr|strow|sthead|prophead|property)$/).filter(row => nearest(row, TABLES) === node).map(row => children(row)
      .filter(cell => /^(?:entry|entrytbl|td|th|stentry|proptype|propvalue|propdesc|proptypehd|propvaluehd|propdeschd)$/.test(cell.localName))
      .map(cell => tableCell(content(cell, 0).join('<br>').replace(/\n/g, '<br>'))));
    const title = children(node).find(child => child.localName === 'title' || child.localName === 'caption');
    if (!rows.length) return title ? [clean(inline(title))] : [];
    const width = Math.max(...rows.map(row => row.length));
    const line = row => `| ${Array.from({ length: width }, (_, i) => row[i] ?? '').join(' | ')} |`;
    return [...(title ? [clean(inline(title))] : []), [line(rows[0]), `| ${Array(width).fill('---').join(' | ')} |`, ...rows.slice(1).map(line)].join('\n')];
  }
  function blocks(node, depth) {
    const out = [];
    for (const child of children(node)) {
      const name = child.localName;
      if (skip.has(name)) continue;
      if (attribute(child, 'conref')) conrefs++;
      if (name === 'include' && child.namespaceURI === 'http://www.w3.org/2001/XInclude') { includes.push(attribute(child, 'href') ?? ''); continue; }
      if (section(child)) {
        const title = heading(child);
        const headed = Boolean(title) && (child === doc.documentElement || name === 'abstract' || children(child).some(c => titled(c) || c.localName === 'info' && children(c).some(titled)));
        const inner = blocks(child, headed ? depth + 1 : depth);
        if (headed) out.push(`${'#'.repeat(Math.min(depth + 1, 6))} ${title}`, ...inner);
        // A unit with a number but no heading reads as a numbered paragraph.
        else if (title) out.push(inner.length ? `${title} ${inner[0]}` : title, ...inner.slice(1));
        else out.push(...inner);
      } else if (section(node) && (titled(child) || name === 'num' || name === 'label')) continue;
      else if (PARAGRAPHS.has(name)) out.push(...paragraph(child));
      else if (LISTS.has(name)) out.push(...list(child, depth));
      else if (TABLES.has(name)) out.push(...table(child));
      else if (CODE.has(name)) out.push(`\`\`\`\n${child.textContent.replace(/^\r?\n|\s+$/g, '')}\n\`\`\``);
      else if (MEDIA.has(name)) out.push(image(child));
      else if (ADMONITIONS.has(name)) {
        const [first = '', ...rest] = content(child, depth);
        out.push(`${name[0].toUpperCase()}${name.slice(1)}: ${first}`, ...rest);
      } else if (HEADINGS.has(name)) out.push(clean(inline(child)));
      // A JATS reference reads as one entry: its label, then the citation.
      else if (name === 'ref' && kind === 'JATS') out.push(clean(children(child).map(inline).join(' ')));
      else out.push(...content(child, depth));
    }
    return out.filter(Boolean);
  }
  const markdown = blocks({ childNodes: [doc.documentElement] }, 0).join('\n\n');
  const unresolved = includes.length + conrefs;
  return { text: markdown, ...(unresolved && { unextracted: true }), warnings: [
    `${kind}: indexed from its XML structure; metadata, DTD entities and conditional processing are not applied${images ? `, and ${images} referenced image${images > 1 ? 's are' : ' is'} not OCRed` : ''}.`,
    ...(includes.length ? [`Unextracted include: ${includes[0].slice(0, 120)}${includes.length > 1 ? ` (+${includes.length - 1} more)` : ''}`] : []),
    ...(conrefs ? [`DITA: ${conrefs} conref${conrefs > 1 ? 's' : ''} not resolved; the referenced content is not indexed here.`] : [])] };
}

function elements(node, pattern) { return Array.from(node.getElementsByTagName('*')).filter(child => pattern.test(child.localName)); }
function nearest(node, names) { for (let p = node.parentNode; p; p = p.parentNode) if (names.has(p.localName)) return p; }
