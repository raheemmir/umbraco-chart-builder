import { describe, expect, it } from 'vitest';
import { parseSpreadsheet } from '../../../src/parsing/parse-spreadsheet.js';
import { applyChartType, CHART_TYPES, detectChartType, showsRightAxisFor } from '../../../src/settings/chart-type.js';

const columns = parseSpreadsheet('Month\tRevenue\tCosts\tMargin\tNote\nJan\t$1\t$2\t3%\tx').columns;
const series = (column, display = 'bar') => ({ column, display });
const allBars = [series('Revenue'), series('Costs'), series('Margin'), series('Note', 'off')];
const displays = (result) => result.map((s) => s.display);

describe('applyChartType', () => {
  it('Bars turns every shown series into bars', () => {
    const mixed = [series('Revenue', 'line'), series('Costs', 'off'), series('Margin'), series('Note', 'off')];
    expect(displays(applyChartType(mixed, columns, CHART_TYPES.bars))).toEqual(['bar', 'off', 'bar', 'off']);
  });

  it('Lines turns every shown series into lines', () => {
    expect(displays(applyChartType(allBars, columns, CHART_TYPES.lines))).toEqual(['line', 'line', 'line', 'off']);
  });

  it('Bars + line keeps series in the first series’ unit as bars and draws other units as lines', () => {
    expect(displays(applyChartType(allBars, columns, CHART_TYPES.barsAndLine))).toEqual(['bar', 'bar', 'line', 'off']);
  });

  it('Bars + line draws everything after the first series as lines when all units match', () => {
    const sameUnit = parseSpreadsheet('Month\tA\tB\tC\nJan\t1\t2\t3').columns;
    expect(displays(applyChartType([series('A'), series('B'), series('C')], sameUnit, CHART_TYPES.barsAndLine))).toEqual(['bar', 'line', 'line']);
  });

  it('applies to every numeric series when all of them are off', () => {
    const allOff = allBars.map((s) => ({ ...s, display: 'off' }));
    expect(displays(applyChartType(allOff, columns, CHART_TYPES.lines))).toEqual(['line', 'line', 'line', 'off']);
  });
});

describe('detectChartType', () => {
  it('recognises each chart type from the series settings', () => {
    expect(detectChartType(allBars, columns)).toBe(CHART_TYPES.bars);
    expect(detectChartType(applyChartType(allBars, columns, CHART_TYPES.lines), columns)).toBe(CHART_TYPES.lines);
    expect(detectChartType(applyChartType(allBars, columns, CHART_TYPES.barsAndLine), columns)).toBe(CHART_TYPES.barsAndLine);
  });

  it('reports custom combinations and charts with nothing shown', () => {
    expect(detectChartType([series('Revenue', 'line'), series('Costs')], columns)).toBe('custom');
    expect(detectChartType([series('Revenue', 'off')], columns)).toBeNull();
  });
});

describe('the Bars + line default', () => {
  it('shows values on the lines and nowhere else', () => {
    const result = applyChartType(allBars, columns, CHART_TYPES.barsAndLine);
    expect(result.map((s) => [s.column, s.display, s.showValues])).toEqual([
      ['Revenue', 'bar', false], ['Costs', 'bar', false], ['Margin', 'line', true], ['Note', 'off', undefined],
    ]);
  });

  it('turns values off again for Bars and Lines', () => {
    const combo = applyChartType(allBars, columns, CHART_TYPES.barsAndLine);
    expect(applyChartType(combo, columns, CHART_TYPES.lines).map((s) => s.showValues)).toEqual([false, false, false, undefined]);
  });

  it('hides the right axis only for Bars + line', () => {
    expect(showsRightAxisFor(CHART_TYPES.barsAndLine)).toBe(false);
    expect(showsRightAxisFor(CHART_TYPES.bars)).toBe(true);
    expect(showsRightAxisFor(CHART_TYPES.lines)).toBe(true);
  });
});
