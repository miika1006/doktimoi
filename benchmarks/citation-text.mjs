/**
 * Joins comma-separated inline code ranges to the file in their first span.
 * Only explicit ranges on the same line continue a citation.
 * @example joinInlineRanges('`rules.md:1-4`, `8-9`') // '`rules.md:1-4, 8-9`'
 */
export function joinInlineRanges(text) {
  return text.replace(/(`[\w./-]+\.[a-zA-Z0-9]{1,8}(?::|#L)\d+(?:[-–]L?\d+)?(?:,[ \t]*L?\d+[-–]L?\d+)*)`((?:,[ \t]*`L?\d+[-–]L?\d+`)+)/g,
    (_, first, following) => first + following.replaceAll('`', '') + '`');
}

/** Normalizes Unicode, case and whitespace for source comparisons.
 * @example normalize('Word\nWRAP') // 'word wrap'
 */
export function normalize(text) {
  return String(text).normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
}
