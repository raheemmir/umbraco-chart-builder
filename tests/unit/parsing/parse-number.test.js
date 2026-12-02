import { describe, expect, it } from 'vitest';
import { isMissingValue, parseNumber, REJECTION_REASONS } from '../../../src/parsing/parse-number.js';

describe('parseNumber reads numbers', () => {
  it.each([
    ['42', 42], ['-3.5', -3.5], ['.5', 0.5], ['1,234', 1234], ['1,234,567.89', 1234567.89],
    ['+7', 7], ['0', 0], ['−3', -3], ['007', 7], ['1.5E+03', 1500], ['2.5e-2', 0.025],
  ])('%j → %j', (cell, value) => {
    expect(parseNumber(cell)).toMatchObject({ kind: 'number', value, unit: '' });
  });

  it.each([
    ['$1,200', 1200, '$'], ['$ 48.5', 48.5, '$'], [' $48.5 ', 48.5, '$'], ['-$5', -5, '$'], ['$-5', -5, '$'],
    ['C$1,234.56', 1234.56, 'C$'], ['CA$1,234.56', 1234.56, 'CA$'], ['US$5', 5, 'US$'],
    ['1,000 CAD', 1000, 'CAD'], ['USD 250', 250, 'USD'], ['1,000 cad', 1000, 'CAD'],
    ['12.5%', 12.5, '%'], ['-0.5 %', -0.5, '%'],
  ])('%j → %j with unit %j', (cell, value, unit) => {
    expect(parseNumber(cell)).toMatchObject({ kind: 'number', value, unit });
  });

  it.each([
    ['(1,234.50)', -1234.5, ''], ['($300)', -300, '$'], ['$(2,100)', -2100, '$'], ['$ (2,100.00)', -2100, '$'], ['(12%)', -12, '%'], ['500-', -500, ''],
  ])('reads the accounting negative %j as %j', (cell, value, unit) => {
    expect(parseNumber(cell)).toMatchObject({ kind: 'number', value, unit });
  });

  it.each([[' $-   ', '$'], ['$ -', '$'], ['$ —', '$'], ['CAD -', 'CAD']])('reads the Excel accounting zero %j as 0', (cell, unit) => {
    expect(parseNumber(cell)).toMatchObject({ kind: 'number', value: 0, unit });
  });
});

describe('parseNumber recognises missing values', () => {
  it.each(['', '   ', 'N/A', 'n/a', '#N/A', '-', '—', 'NaN', 'null', '#DIV/0!', '..', '$ N/A'])('%j is missing, never zero', (cell) => {
    expect(parseNumber(cell)).toEqual({ kind: 'missing', value: null, unit: '' });
    expect(isMissingValue(cell)).toBe(cell !== '$ N/A');
  });
});

describe('parseNumber explains what it rejects', () => {
  it.each([
    ['TBD', REJECTION_REASONS.notANumber, ''],
    ['12abc', REJECTION_REASONS.unrecognisedText, 'abc'],
    ['5 kg', REJECTION_REASONS.unrecognisedText, 'kg'],
    ['€5', REJECTION_REASONS.unrecognisedText, '€'],
    ['1/2', REJECTION_REASONS.unrecognisedText, '/'],
    ['12,34,567', REJECTION_REASONS.misplacedComma, ''],
    ['1,2345', REJECTION_REASONS.misplacedComma, ''],
    ['1,', REJECTION_REASONS.misplacedComma, ''],
    ['5.', REJECTION_REASONS.misplacedDecimalPoint, ''],
    ['1.2.3', REJECTION_REASONS.tooManyDecimalPoints, ''],
    ['1 234', REJECTION_REASONS.spaceInsideNumber, '234'],
    ['--5', REJECTION_REASONS.conflictingSigns, ''],
    ['(-5)', REJECTION_REASONS.conflictingSigns, ''],
    ['$5%', REJECTION_REASONS.conflictingUnits, ''],
    ['(5', REJECTION_REASONS.unbalancedParentheses, ''],
    ['5)', REJECTION_REASONS.unbalancedParentheses, ')'],
  ])('%j is text because of %s', (cell, reason, detail) => {
    expect(parseNumber(cell)).toEqual({ kind: 'text', value: null, unit: '', reason, detail });
  });

  it.each(['12,5', '0,75', '1.234,56'])('%j uses a decimal comma, which is reported rather than guessed', (cell) => {
    expect(parseNumber(cell)).toMatchObject({ kind: 'decimal-comma', value: null, reason: REJECTION_REASONS.decimalComma });
  });
});

describe('decimal places', () => {
  it.each([
    ['4.0%', 1], ['4.10%', 2], ['$1,234.50', 2], ['12,840', 0], ['$(2,100.00)', 2], ['1.5E+03', 0], ['2.5e-2', 3], ['$ -', 0], ['.5', 1],
  ])('%j has %j decimal places, as written', (cell, decimals) => {
    expect(parseNumber(cell).decimals).toBe(decimals);
  });
});
