// One search for every list. A row is findable by anything the row prints: the
// stored Arabic, the same Arabic typed without its diacritics or with a bare alef,
// the English the translator puts on the page, and the digits of a numeric cell.
import { translateText } from './i18n.js';

// The letters Arabic writes more than one way: hamza carriers, alef maqsura, ta
// marbuta, the diacritics and the tatweel that stretching a word adds.
export function fold(value) {
  return String(value ?? '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/[\u0649\u0626]/g, '\u064A')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0629/g, '\u0647')
    .replace(/[\u200C-\u200F\u00A0]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

// "18,000 ج" is findable as 18000, and "HR-1001" as 1001.
const digitsOf = (text) => String(text ?? '').replace(/[^\d]/g, '');

// The searchable text of one row, built from the very cells the row prints.
export function rowIndex(cells) {
  const parts = [];
  for (const cell of cells) {
    if (cell === null || cell === undefined || cell === '') continue;
    const text = String(cell);
    parts.push(text);
    const english = translateText(text);
    if (english !== text) parts.push(english);
    const digits = digitsOf(text);
    if (digits) parts.push(digits);
  }
  return fold(parts.join(' | '));
}

// Every word typed has to land somewhere in the row, so two words narrow instead
// of widening. A word carrying digits also matches the digits alone.
export function tokensOf(term) {
  return fold(term)
    .split(' ')
    .filter(Boolean)
    .map((word) => {
      const digits = digitsOf(word);
      return digits && digits !== word ? [word, digits] : [word];
    });
}

export function matchesQuery(index, tokens) {
  return tokens.every((alternatives) => alternatives.some((word) => index.includes(word)));
}
