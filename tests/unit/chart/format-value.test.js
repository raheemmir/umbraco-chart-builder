import { describe, expect, it } from 'vitest';
import { axisTickFormatter, formatValue } from '../../../src/chart/format-value.js';

describe('formatValue with decimal places', () => {
  it('shows exactly the decimal places the spreadsheet used', () => {
    expect(formatValue(4, '%', { decimals: 1 })).toBe('4.0%');
    expect(formatValue(98, '$', { decimals: 0 })).toBe('$98');
    expect(formatValue(1234.5, '$', { decimals: 2 })).toBe('$1,234.50');
    expect(formatValue(4.125, '%')).toBe('4.13%');
  });
});

describe('formatValue', () => {
  it.each([
    [1200, '$', '$1,200'], [-2100, '$', '-$2,100'], [4.5, '%', '4.5%'], [1000, 'USD', '1,000 USD'], [100, 'kr', '100 kr'], [0.125, '', '0.13'], [null, '$', ''],
  ])('formats %j with %j as %j', (value, unit, expected) => {
    expect(formatValue(value, unit)).toBe(expected);
  });

  it('shortens values only when asked for compact labels', () => {
    expect(formatValue(545931, '', { compact: true })).toBe('545.9K');
    expect(formatValue(1_250_000, '$', { compact: true })).toBe('$1.3M');
    expect(formatValue(-5_000, '$', { compact: true })).toBe('-$5K');
    expect(formatValue(545931)).toBe('545,931');
  });
});

describe('formatValue with decimal places', () => {
  it('shows exactly the decimal places the spreadsheet used', () => {
    expect(formatValue(4, '%', { decimals: 1 })).toBe('4.0%');
    expect(formatValue(98, '$', { decimals: 0 })).toBe('$98');
    expect(formatValue(1234.5, '$', { decimals: 2 })).toBe('$1,234.50');
    expect(formatValue(4.125, '%')).toBe('4.13%');
  });
});

describe('axisTickFormatter', () => {
  const formatTicks = (unit, ...values) => {
    const ticks = values.map((value) => ({ value }));
    return ticks.map((tick, index) => axisTickFormatter(unit)(tick.value, index, ticks));
  };

  it('uses full numbers when every tick is below 10,000', () => {
    expect(formatTicks('$', 0, 2500, 5000)).toEqual(['$0', '$2,500', '$5,000']);
  });

  it('uses compact labels for every tick once the axis reaches 10,000', () => {
    expect(formatTicks('$', -5000, 0, 5000, 15000)).toEqual(['-$5K', '$0', '$5K', '$15K']);
  });
});
