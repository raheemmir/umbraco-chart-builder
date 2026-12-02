import { describe, expect, it } from 'vitest';
import { nameColumns, parseTable, splitIntoGrid } from '../../../src/parsing/parse-table.js';

const noticeTexts = (result) => result.notices.map((notice) => notice.text);

describe('parseTable', () => {
  it('uses the first row as column headers', () => {
    const { headers, rows } = parseTable('Month\tSales\nJan\t10\nFeb\t20');
    expect(headers.map((header) => header.name)).toEqual(['Month', 'Sales']);
    expect(rows).toEqual([['Jan', '10'], ['Feb', '20']]);
  });

  it('accepts Windows line endings and a trailing newline', () => {
    expect(parseTable('A\tB\r\n1\t2\r\n3\t4\r\n').rows).toEqual([['1', '2'], ['3', '4']]);
  });

  it('keeps tabs, newlines and escaped quotes inside quoted cells', () => {
    const { rows } = parseTable('Name\tNote\n"Multi\nline"\t"a\tb"\nX\t"He said ""hi"""');
    expect(rows).toEqual([['Multi\nline', 'a\tb'], ['X', 'He said "hi"']]);
  });

  it('trims the padding Excel adds around cells but keeps empty cells', () => {
    expect(parseTable('A\tB\n x \t\n\t $1,000 ').rows).toEqual([['x', ''], ['', '$1,000']]);
  });

  it('pads short rows and says so', () => {
    const result = parseTable('A\tB\tC\n1\t2\n3\t4\t5');
    expect(result.rows).toEqual([['1', '2', ''], ['3', '4', '5']]);
    expect(noticeTexts(result)).toContainEqual(expect.stringMatching(/padded/));
  });

  it('returns nothing for blank text and warns when there are only headers', () => {
    expect(parseTable('  \n\n').headers).toEqual([]);
    expect(noticeTexts(parseTable('A\tB'))).toContainEqual(expect.stringMatching(/Only a header row/));
  });

  it('warns when the pasted text is not tab separated', () => {
    expect(noticeTexts(parseTable('a,b\n1,2'))).toContainEqual(expect.stringMatching(/separated by tabs/));
  });
});

describe('splitIntoGrid', () => {
  it('removes blank rows at the edges and empty columns on the right', () => {
    expect(splitIntoGrid('\n\t\nA\tB\t\t\n1\t2\t\t\n\t\t\t\n\n').grid).toEqual([['A', 'B'], ['1', '2']]);
  });

  it('keeps blank rows in the middle of the data', () => {
    expect(splitIntoGrid('A\n1\n\n2').grid).toEqual([['A'], ['1'], [''], ['2']]);
  });
});

describe('nameColumns', () => {
  it('names blank headers and marks generated or duplicated names as not unique', () => {
    expect(nameColumns(['', 'Sales', 'sales', 'Region'])).toEqual([
      { name: 'Column 1', isDuplicate: false, hasUniqueHeader: false },
      { name: 'Sales', isDuplicate: true, hasUniqueHeader: false },
      { name: 'sales (2)', isDuplicate: true, hasUniqueHeader: false },
      { name: 'Region', isDuplicate: false, hasUniqueHeader: true },
    ]);
  });

  it('collapses whitespace inside header labels', () => {
    expect(nameColumns(['  Net\n revenue ']).map((column) => column.name)).toEqual(['Net revenue']);
  });
});
