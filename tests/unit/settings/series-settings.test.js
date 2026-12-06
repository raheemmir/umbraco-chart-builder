import { describe, expect, it } from 'vitest';
import { parseSpreadsheet } from '../../../src/parsing/parse-spreadsheet.js';
import { carrySeriesToNewData, matchSeriesToColumns } from '../../../src/settings/series-settings.js';

const columnsOf = (pastedText) => parseSpreadsheet(pastedText).columns;
const series = (column, display = 'bar', color = '') => ({ column, display, color, showValues: false, labelPosition: null });

describe('matchSeriesToColumns (opening a saved value)', () => {
  it('keeps saved series, adds defaults for new columns and drops columns that are gone', () => {
    const columns = columnsOf('Month\tSales\tCosts\tNote\nJan\t1\t2\tx');
    const saved = [series('Costs', 'line'), series('Gone', 'line')];
    expect(matchSeriesToColumns(saved, columns)).toEqual([series('Sales'), series('Costs', 'line'), series('Note', 'off')]);
  });

  it('always uses the first column for the x-axis, so it never becomes a series', () => {
    expect(matchSeriesToColumns([series('Month', 'line')], columnsOf('Month\tB\nJan\t1'))).toEqual([series('B')]);
  });

  it('turns off a saved series whose column is no longer numeric', () => {
    expect(matchSeriesToColumns([series('B', 'line')], columnsOf('A\tB\nx\thigh'))).toEqual([series('B', 'off')]);
  });
});

describe('carrySeriesToNewData (pasting replacement data)', () => {
  const before = columnsOf('Month\tSales\tCosts\nJan\t1\t2');
  const saved = [series('Sales', 'line'), series('Costs', 'off')];

  it('starts from defaults when there was no data before', () => {
    expect(carrySeriesToNewData(saved, [], before)).toEqual([series('Sales'), series('Costs')]);
  });

  it('keeps settings for columns whose header still matches', () => {
    expect(carrySeriesToNewData(saved, before, columnsOf('Month\tCosts\tSales\tProfit\nFeb\t5\t6\t7')))
      .toEqual([series('Costs', 'off'), series('Sales', 'line'), series('Profit')]);
  });

  it('resets settings for renamed columns', () => {
    expect(carrySeriesToNewData(saved, before, columnsOf('Month\tRevenue\tCosts\nFeb\t5\t6')))
      .toEqual([series('Revenue'), series('Costs', 'off')]);
  });

  it('resets a column that changed from numbers to text', () => {
    expect(carrySeriesToNewData(saved, before, columnsOf('Month\tSales\tCosts\nFeb\thigh\t6'))[0]).toEqual(series('Sales', 'off'));
  });

  it('resets a column that used to be the x-axis', () => {
    const result = carrySeriesToNewData([series('Month', 'line')], before, columnsOf('Quarter\tMonth\nQ1\t1'));
    expect(result).toEqual([series('Month')]);
  });

  it('never moves settings onto duplicated or generated headers', () => {
    const withBlankHeader = columnsOf('Month\tSales\t\nJan\t1\t2');
    const result = carrySeriesToNewData([series('Sales', 'line'), series('Column 3', 'line')], withBlankHeader, columnsOf('Month\tSales\tSales\t\nFeb\t1\t2\t3'));
    expect(result.map((s) => s.display)).toEqual(['bar', 'bar', 'bar']);
  });
});
