import { describe, expect, it } from 'vitest';
import {
  addColumn, addRow, CELL_MOVES, cellAfterMove, columnLetter, createStarterGrid, gridFromTabSeparated, gridWidth, pasteBlock, moveForKey, removeColumn, removeRow, setCell,
} from '../../../src/editor/table-grid.js';

const grid = [['Month', 'Sales'], ['Jan', '1'], ['Feb', '2']];

describe('columnLetter', () => {
  it('names columns like a spreadsheet', () => {
    expect([0, 1, 25, 26, 27, 51, 52, 701, 702].map(columnLetter)).toEqual(['A', 'B', 'Z', 'AA', 'AB', 'AZ', 'BA', 'ZZ', 'AAA']);
  });
});

describe('table grid editing', () => {
  it('starts an empty table with a header row and three data rows', () => {
    expect(createStarterGrid()).toEqual(Array.from({ length: 4 }, () => ['', '', '']));
    expect(gridFromTabSeparated('')).toEqual(createStarterGrid());
  });

  it('reads existing data into a grid', () => {
    expect(gridFromTabSeparated('Month\tSales\nJan\t1')).toEqual([['Month', 'Sales'], ['Jan', '1']]);
  });

  it('adds an empty row or column', () => {
    expect(addRow(grid).at(-1)).toEqual(['', '']);
    expect(addColumn(grid).map((row) => row.at(-1))).toEqual(['', '', '']);
  });

  it('removes a row or column but never the last one', () => {
    expect(removeRow(grid, 1)).toEqual([['Month', 'Sales'], ['Feb', '2']]);
    expect(removeColumn(grid, 0)).toEqual([['Sales'], ['1'], ['2']]);
    expect(removeRow([['Only']], 0)).toEqual([['Only']]);
    expect(removeColumn([['Only'], ['x']], 0)).toEqual([['Only'], ['x']]);
  });

  it('changes one cell without touching the original grid', () => {
    const changed = setCell(grid, 2, 1, '5');
    expect(changed[2]).toEqual(['Feb', '5']);
    expect(grid[2]).toEqual(['Feb', '2']);
  });

  it('pastes a block of cells, growing the grid when needed', () => {
    const pasted = pasteBlock(grid, 2, 1, [['20', 'x'], ['30', 'y']]);
    expect(pasted).toEqual([['Month', 'Sales', ''], ['Jan', '1', ''], ['Feb', '20', 'x'], ['', '30', 'y']]);
    expect(gridWidth(pasted)).toBe(3);
  });
});

describe('keyboard movement', () => {
  const inMiddle = { caretAtStart: false, caretAtEnd: false };
  const anywhere = { caretAtStart: true, caretAtEnd: true };

  it('maps keys to moves like a spreadsheet', () => {
    expect(moveForKey({ key: 'ArrowUp' }, inMiddle)).toBe(CELL_MOVES.up);
    expect(moveForKey({ key: 'ArrowDown' }, inMiddle)).toBe(CELL_MOVES.down);
    expect(moveForKey({ key: 'Enter' }, inMiddle)).toBe(CELL_MOVES.downOrNewRow);
    expect(moveForKey({ key: 'Enter', shiftKey: true }, inMiddle)).toBe(CELL_MOVES.up);
    expect(moveForKey({ key: 'ArrowLeft' }, anywhere)).toBe(CELL_MOVES.left);
    expect(moveForKey({ key: 'ArrowRight' }, anywhere)).toBe(CELL_MOVES.right);
  });

  it('leaves left and right to the text until the caret reaches its edge', () => {
    expect(moveForKey({ key: 'ArrowLeft' }, inMiddle)).toBeNull();
    expect(moveForKey({ key: 'ArrowRight' }, { caretAtStart: true, caretAtEnd: false })).toBeNull();
    expect(moveForKey({ key: 'ArrowLeft' }, { caretAtStart: false, caretAtEnd: true })).toBeNull();
  });

  it('ignores selection and shortcut keys', () => {
    expect(moveForKey({ key: 'ArrowLeft', shiftKey: true }, anywhere)).toBeNull();
    expect(moveForKey({ key: 'ArrowUp', shiftKey: true }, anywhere)).toBeNull();
    expect(moveForKey({ key: 'ArrowDown', metaKey: true }, anywhere)).toBeNull();
    expect(moveForKey({ key: 'Enter', ctrlKey: true }, anywhere)).toBeNull();
    expect(moveForKey({ key: 'Tab' }, anywhere)).toBeNull();
    expect(moveForKey({ key: 'a' }, anywhere)).toBeNull();
  });

  it('stays inside the grid, and Enter on the last row adds one', () => {
    expect(cellAfterMove(grid, { row: 0, column: 0 }, CELL_MOVES.up)).toBeNull();
    expect(cellAfterMove(grid, { row: 0, column: 0 }, CELL_MOVES.left)).toBeNull();
    expect(cellAfterMove(grid, { row: 2, column: 1 }, CELL_MOVES.right)).toBeNull();
    expect(cellAfterMove(grid, { row: 2, column: 1 }, CELL_MOVES.down)).toBeNull();
    expect(cellAfterMove(grid, { row: 1, column: 0 }, CELL_MOVES.right)).toEqual({ row: 1, column: 1, addsRow: false });
    expect(cellAfterMove(grid, { row: 0, column: 1 }, CELL_MOVES.downOrNewRow)).toEqual({ row: 1, column: 1, addsRow: false });
    expect(cellAfterMove(grid, { row: 2, column: 1 }, CELL_MOVES.downOrNewRow)).toEqual({ row: 3, column: 1, addsRow: true });
  });
});
