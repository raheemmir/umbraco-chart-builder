import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { csvToTabSeparated, gridToTabSeparated } from '../../../src/parsing/convert-to-tab-separated.js';
import { splitIntoGrid } from '../../../src/parsing/parse-table.js';

describe('csvToTabSeparated', () => {
  it('converts a CSV exported by Excel, keeping quoted commas inside cells', () => {
    const csv = '﻿Region,Revenue\r\nNorth,"$1,200"\r\n"East, coastal",950\r\n';
    const { text, notices } = csvToTabSeparated(csv);
    expect(splitIntoGrid(text).grid).toEqual([['Region', 'Revenue'], ['North', '$1,200'], ['East, coastal', '950']]);
    expect(notices).toEqual([]);
  });

  it('keeps cells that contain quotes, tabs or line breaks', () => {
    const csv = 'Name,Note\nA,"He said ""hi"""\nB,"two\nlines"\nC,"has\ttab"';
    expect(splitIntoGrid(csvToTabSeparated(csv).text).grid).toEqual([
      ['Name', 'Note'], ['A', 'He said "hi"'], ['B', 'two\nlines'], ['C', 'has\ttab'],
    ]);
  });

  it('reports an empty file', () => {
    expect(csvToTabSeparated('﻿  \n')).toEqual({ text: '', notices: [{ level: 'warning', text: 'The CSV file is empty.' }] });
  });

  it('warns about unmatched quotes', () => {
    expect(csvToTabSeparated('A,B\n1,"unclosed').notices[0].text).toMatch(/quotation marks/);
  });
});

describe('gridToTabSeparated', () => {
  const cell = fc.string({ maxLength: 12 }).map((text) => text.trim()).filter((text) => text !== '');
  const grids = fc.integer({ min: 1, max: 5 }).chain((width) => fc.array(fc.array(cell, { minLength: width, maxLength: width }), { minLength: 1, maxLength: 6 }));

  it('produces text that splits back into exactly the same grid', () => {
    fc.assert(fc.property(grids, (grid) => {
      expect(splitIntoGrid(gridToTabSeparated(grid)).grid).toEqual(grid);
    }), { numRuns: 1_000 });
  });
});
