/**
 * Chunking presets a folder chooses between by known-item tests (plan 6.4): `sections`, the
 * converters' chunks (a section, split at about 2,400 characters), and `merged`, where the
 * parts of a section that the size limit split are joined again up to MERGED_CHARS. Long
 * sections in note collections read best whole; reference pages with many small sections do
 * not need it, and larger chunks there only cost tokens. The choice is made when every source is
 * converted in one update (first build, converter change) and kept in the manifest, so searches
 * and later incremental updates chunk alike.
 * shortcut: a folder keeps its preset until all sources are converted again; re-decide on
 * `build` from the stored chunks if folders drift far from their first content.
 */
import { knownItemScore } from './store.mjs';

export const CHUNKING_PRESETS = Object.freeze(['sections', 'merged']);
const MERGED_CHARS = 4800;
// `merged` must beat `sections` by this much mean reciprocal rank, so near ties keep the default.
const PRESET_MARGIN = 0.01;
const SPAN = /^(.*):(\d+)-(\d+)$/;
const lineCount = text => text.split('\n').length;

/**
 * Joins consecutive chunks of one source that share their heading path and location kind and
 * follow each other in the source, while the joined text stays within MERGED_CHARS. Blank lines
 * fill the gap between them, so every line keeps its number. Chunks with a visual, chunks that
 * open with a Markdown heading, and chunks whose text does not span exactly their line range
 * stay as they are.
 * @example mergeSections([{ location: 'lines:1-2', heading: 'A', text: 'a\nb' }, { location: 'lines:4-4', heading: 'A', text: 'c' }])
 *   // [{ location: 'lines:1-4', heading: 'A', text: 'a\nb\n\nc' }]
 */
export function mergeSections(chunks) {
  const out = [];
  for (const chunk of chunks) {
    const last = out.at(-1);
    const a = last && SPAN.exec(last.location), b = SPAN.exec(chunk.location);
    // A chunk that opens with a heading starts a section of its own, even under an equal heading path.
    const joinable = a && b && a[1] === b[1] && last.heading === chunk.heading && !last.visual && !chunk.visual && !/^#{1,6}\s/.test(chunk.text)
      && Number(b[2]) > Number(a[3]) && lineCount(last.text) === Number(a[3]) - Number(a[2]) + 1 && lineCount(chunk.text) === Number(b[3]) - Number(b[2]) + 1
      && last.text.length + chunk.text.length <= MERGED_CHARS;
    if (!joinable) { out.push(chunk); continue; }
    out[out.length - 1] = { ...last, location: `${a[1]}:${a[2]}-${b[3]}`, text: `${last.text}${'\n'.repeat(Number(b[2]) - Number(a[3]))}${chunk.text}` };
  }
  return out;
}

/** The chunks of a source under a preset. */
export const applyChunking = (preset, chunks) => preset === 'merged' ? mergeSections(chunks) : chunks;

/**
 * Chooses the chunking preset of a folder from all its converted sources by known-item tests
 * (knownItemScore) on each preset's chunks. `bodyOf(source, chunk)` gives a chunk's indexed body
 * and `idOf(source, chunk, body)` its name, as the index would store them.
 * @returns {{ preset: string, probes?: Record<string, number>, mrr?: Record<string, number> }}
 */
export function chooseChunking(sources, bodyOf, idOf) {
  const sets = Object.fromEntries(CHUNKING_PRESETS.map(preset => [preset, new Map()]));
  let differs = false;
  for (const { source, chunks } of sources) {
    for (const preset of CHUNKING_PRESETS) {
      const shaped = applyChunking(preset, chunks);
      if (shaped.length !== chunks.length) differs = true;
      for (const chunk of shaped) { const body = bodyOf(chunk); sets[preset].set(idOf(source, chunk, body), body); }
    }
  }
  // No section was split for size: both presets are the same chunks.
  if (!differs) return { preset: 'sections' };
  const scores = Object.fromEntries(CHUNKING_PRESETS.map(preset => [preset, knownItemScore(sets[preset])]));
  const mrr = Object.fromEntries(CHUNKING_PRESETS.map(preset => [preset, scores[preset].mrr]));
  return { preset: mrr.merged >= mrr.sections + PRESET_MARGIN ? 'merged' : 'sections', probes: Object.fromEntries(CHUNKING_PRESETS.map(preset => [preset, scores[preset].probes])), mrr };
}
