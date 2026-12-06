import { describe, expect, it } from 'vitest';
import { DEFAULT_CHART_THEME, isSameChartTheme } from '../../../src/chart/chart-theme.js';

describe('isSameChartTheme', () => {
  it('compares every theme value', () => {
    expect(isSameChartTheme(DEFAULT_CHART_THEME, { ...DEFAULT_CHART_THEME })).toBe(true);
    expect(isSameChartTheme(DEFAULT_CHART_THEME, { ...DEFAULT_CHART_THEME, fontSize: 10 })).toBe(false);
    expect(isSameChartTheme(DEFAULT_CHART_THEME, { ...DEFAULT_CHART_THEME, tooltipBackground: '#fff' })).toBe(false);
  });

  it('treats a missing theme as different', () => {
    expect(isSameChartTheme(DEFAULT_CHART_THEME, undefined)).toBe(false);
  });
});
