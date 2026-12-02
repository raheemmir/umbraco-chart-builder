import { describe, expect, it } from 'vitest';
import { decideColumnKind } from '../../../src/parsing/classify-columns.js';
import { parseSpreadsheet } from '../../../src/parsing/parse-spreadsheet.js';

const REPORT = [
  'Region\tRevenue\tMargin\tNotes\tEmpty',
  'North\t$1,200\t12%\tok\t',
  'South\t(300)\tN/A\tlate\t',
  'East\tTBD\t8.5%\t\t',
].join('\n');

const noticeTexts = (spreadsheet) => spreadsheet.notices.map((notice) => notice.text);

describe('parseSpreadsheet column detection', () => {
  it('detects numeric, text and empty columns', () => {
    expect(parseSpreadsheet(REPORT).columns.map((column) => column.kind)).toEqual(['text', 'numeric', 'numeric', 'text', 'empty']);
  });

  it('reads values, leaving missing and non-numeric cells as gaps', () => {
    const spreadsheet = parseSpreadsheet(REPORT);
    expect(spreadsheet.columns[1].values).toEqual([1200, -300, null]);
    expect(spreadsheet.columns[2].values).toEqual([12, null, 8.5]);
    expect(noticeTexts(spreadsheet)).toContain('“Revenue” has 1 non-numeric value (“TBD”) that will be shown as gaps.');
  });

  it('records the units used in each numeric column', () => {
    const { columns } = parseSpreadsheet(REPORT);
    expect(columns[1].units).toEqual(['$', '']);
    expect(columns[2].units).toEqual(['%']);
  });

  it('warns about mixed units within a column', () => {
    expect(noticeTexts(parseSpreadsheet('A\tB\nx\t$5\ny\t10%'))[0]).toMatch(/mixes units/);
  });

  it('refuses to chart decimal-comma and mixed-format columns', () => {
    const european = parseSpreadsheet('A\tB\nx\t12,5\ny\t3,25');
    expect(european.columns[1]).toMatchObject({ kind: 'unsupported', values: [null, null] });
    expect(noticeTexts(european)[0]).toMatch(/decimal comma/);
    expect(noticeTexts(parseSpreadsheet('A\tB\nx\t12.5\ny\t3,25'))[0]).toMatch(/incompatible/);
  });

  it('quotes at most three examples in a warning', () => {
    const text = ['A\tB', ...['1', '2', '3', '4', '5', 'a', 'b', 'c', 'd'].map((value, row) => `${row}\t${value}`)].join('\n');
    expect(noticeTexts(parseSpreadsheet(text))[0]).toContain('(“a”, “b”, “c”, …)');
  });
});

describe('decideColumnKind', () => {
  it.each([
    [{ number: 0, text: 0, 'decimal-comma': 0 }, 'empty'],
    [{ number: 3, text: 1, 'decimal-comma': 0 }, 'numeric'],
    [{ number: 1, text: 2, 'decimal-comma': 0 }, 'text'],
    [{ number: 0, text: 0, 'decimal-comma': 2 }, 'unsupported'],
  ])('decides %j is %s', (counts, kind) => {
    expect(decideColumnKind(counts)).toBe(kind);
  });
});
