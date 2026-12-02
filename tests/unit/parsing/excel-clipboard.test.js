import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSpreadsheet } from '../../../src/parsing/parse-spreadsheet.js';

const copiedFromExcel = (name) => readFileSync(new URL(`../fixtures/excel-${name}.tsv`, import.meta.url), 'utf8');
const columnsByName = (spreadsheet) => Object.fromEntries(spreadsheet.columns.map((column) => [column.name, column]));

describe('text copied from a real Excel report', () => {
  it('reads the monthly table with accounting, currency and percentage formats', () => {
    const spreadsheet = parseSpreadsheet(copiedFromExcel('monthly'));
    expect(spreadsheet.headers.map((header) => header.name)).toEqual(['Month', 'Stores', 'Sales ($K)', 'Satisfaction %', 'Customers', 'Average order']);
    expect(spreadsheet.rows[0]).toEqual(['2026-07', '12', '$48.5', '82.4%', '12,840', '$38']);

    const columns = columnsByName(spreadsheet);
    expect(columns.Month.kind).toBe('text');
    expect(columns['Sales ($K)']).toMatchObject({ kind: 'numeric', units: ['$'], values: [48.5, 52, 61.3, 74] });
    expect(columns['Satisfaction %']).toMatchObject({ units: ['%'], values: [82.4, 83, 85.1, 86.2] });
    expect(columns.Customers.values).toEqual([12840, 13975, 15210, 17302]);
    expect(spreadsheet.notices).toEqual([]);
  });

  it('reads accounting zeros ("$-") as 0, not as gaps', () => {
    const columns = columnsByName(parseSpreadsheet(copiedFromExcel('channel-usd')));
    expect(columns.Wholesale).toMatchObject({ kind: 'numeric', units: ['$'], values: [0, 0, 0, 0.1] });
  });

  it('reads the percentage share table', () => {
    const columns = columnsByName(parseSpreadsheet(copiedFromExcel('channel-pct')));
    expect(columns.Wholesale.values).toEqual([0, 0, 0, 0.1]);
    expect(columns.Total.values).toEqual([100, 100, 100, 100]);
  });
});
