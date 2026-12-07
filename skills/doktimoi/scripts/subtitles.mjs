import { chunkBlocks, scanBlocks } from './markup.mjs';
import { utf8 } from './extraction.mjs';

const TIME = String.raw`(?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3}`;
const TIMING = new RegExp(String.raw`^[ \t]*(${TIME})[ \t]*-->[ \t]*(${TIME})(?:[ \t]|$)`);

// Subtitle tools also write UTF-16 with a byte order mark.
function decode(buffer) {
  if (buffer[0] === 0xff && buffer[1] === 0xfe) return new TextDecoder('utf-16le', { fatal: true }).decode(buffer);
  if (buffer[0] === 0xfe && buffer[1] === 0xff) return new TextDecoder('utf-16be', { fatal: true }).decode(buffer);
  return utf8(buffer);
}

/**
 * Converts WebVTT or SubRip subtitles to chunks of whole cues. Chunks are exact source lines
 * (`lines:a-b`), timings included, so a citation leads to the cue; each is headed by the time
 * range it covers. The WebVTT header and its style and region definitions, which all precede the
 * cues, are left out.
 * @param {'vtt' | 'srt'} kind
 */
export function subtitles(source, buffer, kind) {
  const text = decode(buffer);
  const lines = text.split('\n').map(line => line.replace(/\r$/, ''));
  const label = kind === 'vtt' ? 'WebVTT' : 'SubRip';
  const blocks = [];
  let cues = 0, untimed = 0;
  for (const [index, block] of scanBlocks(lines).entries()) {
    const body = lines.slice(block.start - 1, block.end);
    if (kind === 'vtt' && (/^(?:STYLE|REGION)(?:[ \t]|$)/.test(body[0]) || (index === 0 && /^WEBVTT(?:[ \t]|$)/.test(body[0])))) continue;
    // A cue's timing follows at most one identifier line (the SubRip counter or a WebVTT cue ID).
    const timing = body.slice(0, 2).map(line => TIMING.exec(line)).find(Boolean);
    if (timing) cues++;
    else if (!(kind === 'vtt' && /^NOTE(?:[ \t]|$)/.test(body[0]))) untimed++;
    blocks.push(timing ? { ...block, from: timing[1], to: timing[2] } : block);
  }
  if (!cues) throw new Error(`Invalid subtitles: no ${label} cue timings found`);
  const heading = pending => {
    const timed = pending.filter(block => block.from);
    return timed.length ? `${timed[0].from} – ${timed.at(-1).to}` : '';
  };
  return { chunks: chunkBlocks(text, source, blocks, { heading }), warnings: [
    `${label}: indexed as source text with cue timings; speakers, sounds and on-screen text may need the recording.`,
    ...(kind === 'vtt' && !/^WEBVTT(?:[ \t]|$)/.test(lines[0]) ? ['WebVTT: the file does not start with WEBVTT; its cues were read anyway.'] : []),
    ...(untimed ? [`${label}: ${untimed} block${untimed > 1 ? 's' : ''} without a valid cue timing indexed as plain text.`] : [])] };
}
