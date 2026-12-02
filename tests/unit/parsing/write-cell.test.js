import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parseNumber } from '../../../src/parsing/parse-number.js';
import { writeNumberCell } from '../../../src/parsing/write-cell.js';

const UNITS = Object.freeze(['', '$', '%', 'C$', 'CA$', 'US$', 'CAD', 'USD']);

describe('writeNumberCell', () => {
  it('writes numbers the way a spreadsheet shows them', () => {
    expect(writeNumberCell(12840, '')).toBe('12,840');
    expect(writeNumberCell(48.5, '$')).toBe('$48.5');
    expect(writeNumberCell(-2100, '$')).toBe('-$2,100');
    expect(writeNumberCell(4.1, '%')).toBe('4.1%');
    expect(writeNumberCell(1500, 'CAD')).toBe('1,500 CAD');
    expect(writeNumberCell(0.5, '')).toBe('0.5');
  });

  it('keeps the decimal places the spreadsheet showed', () => {
    expect(writeNumberCell(4, '%', 1)).toBe('4.0%');
    expect(writeNumberCell(1234.5, '$', 2)).toBe('$1,234.50');
    expect(writeNumberCell(4.125, '%', 1)).toBe('4.125%');
  });

  it('leaves missing values empty', () => {
    expect(writeNumberCell(null, '$')).toBe('');
    expect(writeNumberCell(Number.NaN, '')).toBe('');
  });

  it('always reads back as the same number and unit', () => {
    fc.assert(fc.property(fc.double({ noNaN: true, noDefaultInfinity: true }), fc.constantFrom(...UNITS), fc.integer({ min: 0, max: 6 }), (value, unit, decimals) => {
      const parsed = parseNumber(writeNumberCell(value, unit, decimals));
      expect(parsed.kind).toBe('number');
      expect(parsed.value).toBe(value === 0 ? 0 : value);
      expect(parsed.unit).toBe(unit);
    }), { numRuns: 2_000 });
  });
});
