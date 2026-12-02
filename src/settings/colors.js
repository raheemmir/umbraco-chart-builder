export const DEFAULT_PALETTE = Object.freeze([
  '#3b6fe0', '#f2a33a', '#2fb18f', '#e3555a', '#8b6fd6', '#3fb3d8', '#e17cb0', '#9aa63b', '#7d8597', '#c9733a',
]);

const HEX_DIGITS = '0123456789abcdef';
const HEX_COLOR_LENGTHS = Object.freeze([3, 4, 6, 8]);
const HASH = '#';

export function toHexColor(value) {
  const text = String(value ?? '').trim().toLowerCase();
  const digits = text.startsWith(HASH) ? text.slice(1) : text;
  const isHex = HEX_COLOR_LENGTHS.includes(digits.length) && [...digits].every((character) => HEX_DIGITS.includes(character));
  return isHex ? `${HASH}${digits}` : '';
}

export const paletteColor = (palette, position) => palette[position % palette.length];
