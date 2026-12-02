import { NUMBER_FORMAT } from './number-format.js';

const EXPONENT_MARKER = 'e';

function groupThousands(integerDigits) {
  const groups = [];
  for (let end = integerDigits.length; end > 0; end -= NUMBER_FORMAT.digitsPerThousandsGroup) {
    groups.unshift(integerDigits.slice(Math.max(0, end - NUMBER_FORMAT.digitsPerThousandsGroup), end));
  }
  return groups.join(NUMBER_FORMAT.thousandsSeparator);
}

function writeMagnitude(magnitude, decimals) {
  const text = String(magnitude);
  if (text.includes(EXPONENT_MARKER)) return text;
  const [integerDigits, fractionDigits = ''] = text.split(NUMBER_FORMAT.decimalPoint);
  const paddedFraction = fractionDigits.padEnd(decimals, '0');
  const grouped = groupThousands(integerDigits);
  return paddedFraction ? `${grouped}${NUMBER_FORMAT.decimalPoint}${paddedFraction}` : grouped;
}

export function writeNumberCell(value, unit = '', decimals = 0) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  const sign = value < 0 ? NUMBER_FORMAT.minusSigns[0] : '';
  const magnitude = writeMagnitude(Math.abs(value), decimals);
  if (unit === NUMBER_FORMAT.percentSign) return `${sign}${magnitude}${unit}`;
  if (NUMBER_FORMAT.currencySymbols.includes(unit)) return `${sign}${unit}${magnitude}`;
  if (NUMBER_FORMAT.currencyCodes.includes(unit)) return `${sign}${magnitude} ${unit}`;
  return `${sign}${magnitude}`;
}
