import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parseNumber } from '../../../src/parsing/parse-number.js';

const RUNS = 2_000;
const amounts = fc.integer({ min: -999_999_999_99, max: 999_999_999_99 }).map((cents) => cents / 100);

const FORMATS = Object.freeze({
  grouped: { formatter: new Intl.NumberFormat('en-CA', { minimumFractionDigits: 2 }), unit: '' },
  canadianDollars: { formatter: new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }), unit: '$' },
  canadianDollarsAccounting: { formatter: new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', currencySign: 'accounting' }), unit: '$' },
  americanDollars: { formatter: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }), unit: '$' },
  canadianDollarsInUs: { formatter: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'CAD' }), unit: 'CA$' },
  usDollarsInCanada: { formatter: new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'USD' }), unit: 'US$' },
  currencyCode: { formatter: new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', currencyDisplay: 'code' }), unit: 'CAD' },
});

describe('parseNumber reads back what Intl formats for English Canada and the US', () => {
  for (const [name, { formatter, unit }] of Object.entries(FORMATS)) {
    it(name, () => {
      fc.assert(fc.property(amounts, (amount) => {
        const parsed = parseNumber(formatter.format(amount));
        expect(parsed).toMatchObject({ kind: 'number', value: amount === 0 ? 0 : amount, unit });
      }), { numRuns: RUNS });
    });
  }

  it('percentages', () => {
    const percent = new Intl.NumberFormat('en-CA', { style: 'percent', maximumFractionDigits: 1 });
    fc.assert(fc.property(fc.integer({ min: -100_000, max: 100_000 }), (tenthsOfAPercent) => {
      const parsed = parseNumber(percent.format(tenthsOfAPercent / 1000));
      expect(parsed.kind).toBe('number');
      expect(parsed.unit).toBe('%');
      expect(parsed.value).toBeCloseTo(tenthsOfAPercent / 10, 6);
    }), { numRuns: RUNS });
  });
});

describe('parseNumber never fails in a dangerous way', () => {
  it('always returns a known result and never throws, whatever the text', () => {
    fc.assert(fc.property(fc.string({ unit: 'grapheme', maxLength: 30 }), (text) => {
      const parsed = parseNumber(text);
      expect(['number', 'missing', 'text', 'decimal-comma']).toContain(parsed.kind);
      if (parsed.kind !== 'number') expect(parsed.value).toBeNull();
      if (parsed.kind === 'number') expect(Number.isFinite(parsed.value)).toBe(true);
    }), { numRuns: RUNS * 5 });
  });

  it('never turns text without digits into a number other than the accounting zero', () => {
    const withoutDigits = fc.string({ maxLength: 20 }).filter((text) => ![...text].some((c) => c >= '0' && c <= '9'));
    fc.assert(fc.property(withoutDigits, (text) => {
      const parsed = parseNumber(text);
      if (parsed.kind === 'number') expect(parsed.value).toBe(0);
    }), { numRuns: RUNS * 5 });
  });

  it('reads numbers typed with the characters Excel adds around them', () => {
    const padding = fc.constantFrom('', ' ', '  ', ' ');
    fc.assert(fc.property(amounts, padding, padding, (amount, before, after) => {
      const typed = `${before}${amount.toFixed(2)}${after}`;
      expect(parseNumber(typed)).toMatchObject({ kind: 'number', value: amount === 0 ? 0 : amount, unit: '' });
    }), { numRuns: RUNS });
  });
});
