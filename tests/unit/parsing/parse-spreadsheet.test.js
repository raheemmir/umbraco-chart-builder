import { describe, expect, it } from 'vitest';
import { firstRowLooksLikeData, parseSpreadsheet } from '../../../src/parsing/parse-spreadsheet.js';

const PASTED_WITHOUT_HEADERS = ' 2026-07 \t $30.2 \t $14.1 \t $4.2 \n 2026-08 \t $33.5 \t $15.0 \t $3.5 \n 2026-09 \t $40.1 \t $17.2 \t $4.0 \n 2026-10 \t $49.6 \t $19.9 \t $4.4';

const noticeTexts = (spreadsheet) => spreadsheet.notices.map((notice) => notice.text);

describe('parseSpreadsheet', () => {
  it('warns when the first row looks like data instead of column headers', () => {
    expect(noticeTexts(parseSpreadsheet(PASTED_WITHOUT_HEADERS))).toContainEqual(expect.stringMatching(/first row looks like data/));
  });

  it('does not warn for a normal header row', () => {
    expect(noticeTexts(parseSpreadsheet(`Month\tOnline\tIn store\tPhone\n${PASTED_WITHOUT_HEADERS}`))).toEqual([]);
  });

  it('explains why cells could not be read as numbers', () => {
    const spreadsheet = parseSpreadsheet('Product\tUnits\nA\t1,200\nB\t5 kg\nC\t12,34,567\nD\t900');
    expect(noticeTexts(spreadsheet)).toEqual([
      '“Units” has 2 non-numeric values (“5 kg”: “kg” isn\'t recognised, “12,34,567”: commas must separate groups of three digits) that will be shown as gaps.',
    ]);
  });
});

describe('firstRowLooksLikeData', () => {
  it.each([
    [['2026-07', '$30.2', '$14.1', '$4.2'], true],
    [['Jan', '-5', '12.5%'], true],
    [['Month', 'Revenue', 'Costs'], false],
    [['Metric', '2024', '2025', '2026'], false],
    [['', '', ''], false],
  ])('%j → %s', (headerCells, expected) => {
    expect(firstRowLooksLikeData(headerCells)).toBe(expected);
  });
});
