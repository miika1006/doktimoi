export const LINE_RANGES = String.raw`L?\d+(?:[-–]L?\d+)?(?:,[ \t]*:?L?\d+(?:[-–]L?\d+)?)*`;

/**
 * Splits a matched citation into inclusive pairs. Callers validate them against the cited file.
 * @example lineRanges('L2-L4, 8') // [{ first: 2, last: 4 }, { first: 8, last: 8 }]
 */
export function lineRanges(list) {
  return list.split(/,\s*/).map(range => {
    const [first, last = first] = range.replace(/^:?L?/, '').split(/[-–]L?/).map(Number);
    return { first, last };
  });
}

/**
 * Joins comma-separated inline code ranges to the file in their first span.
 * Only explicit ranges on the same line continue a citation.
 * @example joinInlineRanges('`rules.md:1-4`, `8-9`') // '`rules.md:1-4, 8-9`'
 */
export function joinInlineRanges(text) {
  return text.replace(/(`[^`\r\n]+\.[a-zA-Z0-9]{1,8}(?::|#L)\d+(?:[-–]L?\d+)?(?:,[ \t]*L?\d+[-–]L?\d+)*)`((?:,[ \t]*`L?\d+[-–]L?\d+`)+)/g,
    (_, first, following) => first + following.replaceAll('`', '') + '`');
}

/**
 * Finds a known name split by citation punctuation or whitespace, longest first.
 * @example const fullName = sourceNames(['week one.md'])
 * fullName('week one.md:2', 11) // 'week one.md'
 */
export function sourceNames(sources) {
  const split = [...sources].filter(file => /[^\w./-]/.test(file)).sort((a, b) => b.length - a.length);
  return (text, end) => split.find(file => text.endsWith(file, end)
    && (file.length === end || /[\s/`'"()<>\[\]{},;|*]/.test(text[end - file.length - 1])));
}

/** Normalizes Unicode, case and whitespace for source comparisons.
 * @example normalize('Word\nWRAP') // 'word wrap'
 */
export function normalize(text) {
  return String(text).normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
}
