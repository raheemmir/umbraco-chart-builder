export const isDigit = (character) => character >= '0' && character <= '9';

export const isLetter = (character) => character.toLowerCase() !== character.toUpperCase();

export const isWhitespace = (character) => character.trim() === '';

export const unifyLineEndings = (text) => text.replaceAll('\r\n', '\n').replaceAll('\r', '\n');

export const collapseWhitespace = (text) => [...text].map((character) => (isWhitespace(character) ? ' ' : character))
  .join('')
  .split(' ')
  .filter(Boolean)
  .join(' ');

export const isBlank = (text) => String(text ?? '').trim() === '';
