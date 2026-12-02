import { NUMBER_FORMAT } from './number-format.js';
import { isDigit, isLetter, isWhitespace } from './text.js';

export const REJECTION_REASONS = Object.freeze({
  notANumber: 'not-a-number',
  unrecognisedText: 'unrecognised-text',
  decimalComma: 'decimal-comma',
  misplacedComma: 'misplaced-comma',
  misplacedDecimalPoint: 'misplaced-decimal-point',
  tooManyDecimalPoints: 'too-many-decimal-points',
  spaceInsideNumber: 'space-inside-number',
  conflictingSigns: 'conflicting-signs',
  conflictingUnits: 'conflicting-units',
  unbalancedParentheses: 'unbalanced-parentheses',
});

const SYMBOL_TOKENS = new Map([
  [NUMBER_FORMAT.decimalPoint, 'point'],
  [NUMBER_FORMAT.thousandsSeparator, 'comma'],
  [NUMBER_FORMAT.percentSign, 'percent'],
  [NUMBER_FORMAT.plusSign, 'plus'],
  [NUMBER_FORMAT.openingParenthesis, 'open'],
  [NUMBER_FORMAT.closingParenthesis, 'close'],
  ...NUMBER_FORMAT.minusSigns.map((sign) => [sign, 'minus']),
  ...NUMBER_FORMAT.currencySymbols.filter((symbol) => symbol.length === 1).map((symbol) => [symbol, 'currency']),
]);

const EXPONENT_LETTERS = Object.freeze(['e', 'E']);
const LONE_DASHES = Object.freeze(['-', '–', '—']);

const missingCell = () => ({ kind: 'missing', value: null, unit: '' });
const numberCell = (value, unit, decimals = 0) => ({ kind: 'number', value, unit, decimals });
const rejectedCell = (reason, detail = '') => ({
  kind: reason === REJECTION_REASONS.decimalComma ? 'decimal-comma' : 'text',
  value: null,
  unit: '',
  reason,
  detail,
});

export function isMissingValue(cellText) {
  const text = String(cellText ?? '').trim().toLowerCase();
  return text === '' || NUMBER_FORMAT.missingValues.includes(text);
}

export function parseNumber(cellText) {
  if (isMissingValue(cellText)) return missingCell();
  const text = String(cellText).trim();

  const prefix = splitLeadingCurrency(text);
  if (prefix && LONE_DASHES.includes(prefix.rest)) return numberCell(0, prefix.currency);
  if (prefix && isMissingValue(prefix.rest)) return missingCell();
  if (![...text].some(isDigit)) return rejectedCell(REJECTION_REASONS.notANumber);

  const { tokens, unrecognised } = tokenize(text);
  if (unrecognised) return rejectedCell(REJECTION_REASONS.unrecognisedText, unrecognised);
  return readCell(tokens);
}

function splitLeadingCurrency(text) {
  const currencies = [...NUMBER_FORMAT.currencySymbols, ...NUMBER_FORMAT.currencyCodes].sort((a, b) => b.length - a.length);
  const currency = currencies.find((candidate) => text.toUpperCase().startsWith(candidate));
  return currency ? { currency, rest: text.slice(currency.length).trim() } : null;
}

function endOfRun(text, start, belongsToRun) {
  let end = start;
  while (end < text.length && belongsToRun(text[end])) end += 1;
  return end;
}

function wordToken(word, nextCharacter, previousToken) {
  const symbolWithDollar = `${word.toUpperCase()}$`;
  if (nextCharacter === '$' && NUMBER_FORMAT.currencySymbols.includes(symbolWithDollar)) {
    return { type: 'currency', text: symbolWithDollar, length: word.length + 1 };
  }
  if (NUMBER_FORMAT.currencyCodes.includes(word.toUpperCase())) {
    return { type: 'currency', text: word.toUpperCase(), length: word.length };
  }
  if (EXPONENT_LETTERS.includes(word) && previousToken?.type === 'digits') {
    return { type: 'exponent', text: word, length: word.length };
  }
  return null;
}

function tokenize(text) {
  const tokens = [];
  let position = 0;
  while (position < text.length) {
    const character = text[position];

    if (isWhitespace(character)) {
      position += 1;
    } else if (isDigit(character)) {
      const end = endOfRun(text, position, isDigit);
      tokens.push({ type: 'digits', text: text.slice(position, end) });
      position = end;
    } else if (isLetter(character)) {
      const word = text.slice(position, endOfRun(text, position, isLetter));
      const token = wordToken(word, text[position + word.length], tokens.at(-1));
      if (!token) return { tokens, unrecognised: word };
      tokens.push(token);
      position += token.length;
    } else if (SYMBOL_TOKENS.has(character)) {
      tokens.push({ type: SYMBOL_TOKENS.get(character), text: character });
      position += 1;
    } else {
      return { tokens, unrecognised: character };
    }
  }
  return { tokens, unrecognised: null };
}

function createTokenReader(tokens) {
  let position = 0;
  return {
    next: () => tokens[position],
    nextIs: (type) => tokens[position]?.type === type,
    take(type) {
      if (tokens[position]?.type !== type) return null;
      position += 1;
      return tokens[position - 1];
    },
    isFinished: () => position >= tokens.length,
  };
}

function readCell(tokens) {
  const reader = createTokenReader(tokens);
  const cell = { inParentheses: false, signs: [], units: [], integerDigits: '', fractionDigits: '', exponent: '' };

  readSignsAndCurrency(reader, cell);
  cell.inParentheses = Boolean(reader.take('open'));
  readSignsAndCurrency(reader, cell);
  const amountProblem = readAmount(reader, cell);
  if (amountProblem) return rejectedCell(amountProblem);
  readUnitAfterAmount(reader, cell);
  readTrailingMinus(reader, cell);

  if (cell.inParentheses && !reader.take('close')) return rejectedCell(REJECTION_REASONS.unbalancedParentheses);
  if (!reader.isFinished()) return rejectedCell(leftoverReason(reader.next()), reader.next().text);
  if (cell.units.length > 1) return rejectedCell(REJECTION_REASONS.conflictingUnits);
  if (cell.signs.length > 1 || (cell.inParentheses && cell.signs.length > 0)) return rejectedCell(REJECTION_REASONS.conflictingSigns);

  return numberCell(signedValue(cell), cell.units[0] ?? '', decimalPlaces(cell));
}

function leftoverReason(token) {
  if (token.type === 'close' || token.type === 'open') return REJECTION_REASONS.unbalancedParentheses;
  if (token.type === 'digits') return REJECTION_REASONS.spaceInsideNumber;
  return REJECTION_REASONS.unrecognisedText;
}

function readSignsAndCurrency(reader, cell) {
  for (;;) {
    const currency = reader.take('currency');
    const sign = currency ? null : reader.take('minus') ?? reader.take('plus');
    if (currency) cell.units.push(currency.text);
    else if (sign) cell.signs.push(sign.type);
    else return;
  }
}

function readAmount(reader, cell) {
  const firstDigits = reader.take('digits');
  if (firstDigits) {
    const groupingProblem = readThousandsGroups(reader, cell, firstDigits.text);
    if (groupingProblem) return groupingProblem;
  }
  if (reader.take('point')) {
    const fraction = reader.take('digits');
    if (!fraction) return REJECTION_REASONS.misplacedDecimalPoint;
    cell.fractionDigits = fraction.text;
    if (reader.nextIs('comma')) return REJECTION_REASONS.decimalComma;
    if (reader.nextIs('point')) return REJECTION_REASONS.tooManyDecimalPoints;
  }
  if (!firstDigits && !cell.fractionDigits) return REJECTION_REASONS.notANumber;
  return readExponent(reader, cell);
}

function readThousandsGroups(reader, cell, firstGroup) {
  const groupSize = NUMBER_FORMAT.digitsPerThousandsGroup;
  const groups = [];
  while (reader.take('comma')) {
    const group = reader.take('digits');
    if (!group) return REJECTION_REASONS.misplacedComma;
    groups.push(group.text);
  }

  const looksLikeDecimalComma = groups.length === 1 && groups[0].length < groupSize && !reader.nextIs('point');
  if (looksLikeDecimalComma) return REJECTION_REASONS.decimalComma;
  const groupedCorrectly = groups.length === 0 || (firstGroup.length <= groupSize && groups.every((group) => group.length === groupSize));
  if (!groupedCorrectly) return REJECTION_REASONS.misplacedComma;

  cell.integerDigits = firstGroup + groups.join('');
  return null;
}

function readExponent(reader, cell) {
  if (!reader.take('exponent')) return null;
  const sign = reader.take('minus') ?? reader.take('plus');
  const digits = reader.take('digits');
  if (!digits) return REJECTION_REASONS.unrecognisedText;
  cell.exponent = `${sign?.type === 'minus' ? '-' : ''}${digits.text}`;
  return null;
}

function readUnitAfterAmount(reader, cell) {
  const percent = reader.take('percent');
  if (percent) cell.units.push(percent.text);
  const currency = reader.take('currency');
  if (currency) cell.units.push(currency.text);
}

function readTrailingMinus(reader, cell) {
  if (reader.take('minus')) cell.signs.push('trailing-minus');
}

const decimalPlaces = (cell) => Math.max(0, cell.fractionDigits.length - Number(cell.exponent || 0));

function signedValue(cell) {
  const magnitude = Number(`${cell.integerDigits || '0'}.${cell.fractionDigits || '0'}e${cell.exponent || '0'}`);
  const isNegative = cell.inParentheses || cell.signs.some((sign) => sign !== 'plus');
  return isNegative && magnitude !== 0 ? -magnitude : magnitude;
}
