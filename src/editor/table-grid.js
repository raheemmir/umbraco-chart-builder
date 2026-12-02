import { splitIntoGrid } from '../parsing/parse-table.js';

const STARTER_SIZE = Object.freeze({ rows: 4, columns: 3 });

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
