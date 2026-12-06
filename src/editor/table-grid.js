import { splitIntoGrid } from '../parsing/parse-table.js';

const STARTER_SIZE = Object.freeze({ rows: 4, columns: 3 });

const COLUMN_LETTERS = Object.freeze({ first: 'A'.charCodeAt(0), count: 26 });

export function columnLetter(columnIndex) {
  let remaining = columnIndex + 1;
  let letters = '';
  while (remaining > 0) {
    const letterIndex = (remaining - 1) % COLUMN_LETTERS.count;
    letters = String.fromCharCode(COLUMN_LETTERS.first + letterIndex) + letters;
    remaining = Math.floor((remaining - 1) / COLUMN_LETTERS.count);
  }
  return letters;
}

export const gridWidth = (grid) => Math.max(0, ...grid.map((row) => row.length));

const emptyRow = (width) => Array.from({ length: width }, () => '');

export const createStarterGrid = () => Array.from({ length: STARTER_SIZE.rows }, () => emptyRow(STARTER_SIZE.columns));

export function gridFromTabSeparated(text) {
  const { grid } = splitIntoGrid(text);
  return grid.length > 0 ? grid : createStarterGrid();
}

export const addRow = (grid) => [...grid, emptyRow(gridWidth(grid))];

export const addColumn = (grid) => grid.map((row) => [...row, '']);

export function removeRow(grid, rowIndex) {
  if (grid.length <= 1) return grid;
  return grid.filter((_, index) => index !== rowIndex);
}

export function removeColumn(grid, columnIndex) {
  if (gridWidth(grid) <= 1) return grid;
  return grid.map((row) => row.filter((_, index) => index !== columnIndex));
}

export function setCell(grid, rowIndex, columnIndex, value) {
  return grid.map((row, index) => (index === rowIndex ? row.map((cell, column) => (column === columnIndex ? value : cell)) : row));
}

export function pasteBlock(grid, rowIndex, columnIndex, block) {
  const width = Math.max(gridWidth(grid), columnIndex + gridWidth(block));
  const height = Math.max(grid.length, rowIndex + block.length);
  return Array.from({ length: height }, (_, row) => Array.from({ length: width }, (_, column) => {
    const blockCell = block[row - rowIndex]?.[column - columnIndex];
    return blockCell ?? grid[row]?.[column] ?? '';
  }));
}

export const CELL_MOVES = Object.freeze({ up: 'up', down: 'down', left: 'left', right: 'right', downOrNewRow: 'down-or-new-row' });

export function moveForKey({ key, shiftKey = false, altKey = false, ctrlKey = false, metaKey = false }, { caretAtStart, caretAtEnd }) {
  if (altKey || ctrlKey || metaKey) return null;
  if (key === 'Enter') return shiftKey ? CELL_MOVES.up : CELL_MOVES.downOrNewRow;
  if (shiftKey) return null;
  if (key === 'ArrowUp') return CELL_MOVES.up;
  if (key === 'ArrowDown') return CELL_MOVES.down;
  if (key === 'ArrowLeft' && caretAtStart) return CELL_MOVES.left;
  if (key === 'ArrowRight' && caretAtEnd) return CELL_MOVES.right;
  return null;
}

export function cellAfterMove(grid, { row, column }, move) {
  const lastRow = grid.length - 1;
  const lastColumn = gridWidth(grid) - 1;
  if (move === CELL_MOVES.up) return row > 0 ? { row: row - 1, column, addsRow: false } : null;
  if (move === CELL_MOVES.down) return row < lastRow ? { row: row + 1, column, addsRow: false } : null;
  if (move === CELL_MOVES.left) return column > 0 ? { row, column: column - 1, addsRow: false } : null;
  if (move === CELL_MOVES.right) return column < lastColumn ? { row, column: column + 1, addsRow: false } : null;
  if (move === CELL_MOVES.downOrNewRow) return { row: row + 1, column, addsRow: row === lastRow };
  return null;
}
