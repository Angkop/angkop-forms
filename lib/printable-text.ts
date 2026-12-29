/** The PDF's built-in font covers Western European text. Anything else would print as a wrong letter. */
const UNPRINTABLE = /[^\n\u0020-\u007e\u00a0-\u00ff\u2013\u2014\u2018-\u201a\u201c-\u201e\u2022\u2026\u20ac\u2122]/gu

/** Keeps the base letter of an accented one the font lacks, and drops emoji and the rest. */
export const toPrintable = (text: string) =>
  text
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\t\u2000-\u200a\u202f]/g, ' ')
    .replace(/\u2212/g, '-')
    .replace(UNPRINTABLE, (character) => character.normalize('NFD').replace(UNPRINTABLE, ''))
