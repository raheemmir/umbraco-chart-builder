import Papa from 'papaparse';
import { collapseWhitespace, isBlank, unifyLineEndings } from './text.js';

const TAB = '\t';
const NEWLINE = '\n';
const QUOTE = '"';

const info = (text) => ({ level: 'info', text });
const warning = (text) => ({ level: 'warning', text });
const isBlankRow = (row) => row.every(isBlank);

export function splitIntoGrid(tabSeparatedText) {
  if (typeof tabSeparatedText !== 'string' || isBlank(tabSeparatedText)) return { grid: [], notices: [] };

  const notices = [];
  const { data, errors } = Papa.parse(unifyLineEndings(tabSeparatedText), { delimiter: TAB, newline: NEWLINE, quoteChar: QUOTE });
  if (errors.some((error) => error.type === 'Quotes')) {
    notices.push(warning('Some quotation marks could not be matched. Check cells that contain quotes.'));
  }

  const rows = removeBlankRowsAtEdges(data.map((row) => row.map((cell) => String(cell).trim())));
  if (rows.length === 0) return { grid: [], notices };

  const width = widthWithoutEmptyTrailingColumns(rows);
  if (rows.some((row) => row.length < width)) notices.push(info('Some rows had fewer cells than others and were padded with empty cells.'));
  const grid = rows.map((row) => Array.from({ length: width }, (_, column) => row[column] ?? ''));
  return { grid, notices };
}

function removeBlankRowsAtEdges(rows) {
  const first = rows.findIndex((row) => !isBlankRow(row));
  if (first === -1) return [];
  let last = rows.length - 1;
  while (isBlankRow(rows[last])) last -= 1;
  return rows.slice(first, last + 1);
}

function widthWithoutEmptyTrailingColumns(rows) {
  let width = Math.max(...rows.map((row) => row.length));
  while (width > 0 && rows.every((row) => isBlank(row[width - 1]))) width -= 1;
  return width;
}

export function nameColumns(headerCells) {
  const timesSeen = new Map();
  const named = headerCells.map((cell, index) => {
    const label = collapseWhitespace(cell);
    const baseName = label || `Column ${index + 1}`;
    const key = baseName.toLowerCase();
    const occurrence = (timesSeen.get(key) ?? 0) + 1;
    timesSeen.set(key, occurrence);
    return { key, hasLabel: label !== '', name: occurrence > 1 ? `${baseName} (${occurrence})` : baseName };
  });
  return named.map(({ key, hasLabel, name }) => {
    const isDuplicate = timesSeen.get(key) > 1;
    return { name, isDuplicate, hasUniqueHeader: hasLabel && !isDuplicate };
  });
}

export function parseTable(tabSeparatedText) {
  const { grid, notices } = splitIntoGrid(tabSeparatedText);
  if (grid.length === 0) return { headerCells: [], headers: [], rows: [], notices };

  const [headerCells, ...rows] = grid;
  const headers = nameColumns(headerCells);
  return { headerCells, headers, rows, notices: [...notices, ...tableNotices(headerCells, headers, rows)] };
}

function tableNotices(headerCells, headers, rows) {
  const notices = [];
  const unnamedCount = headerCells.filter(isBlank).length;
  if (unnamedCount === 1) notices.push(info('1 column has no header and was given a generic name.'));
  if (unnamedCount > 1) notices.push(info(`${unnamedCount} columns have no header and were given generic names.`));

  if (headers.some((header) => header.isDuplicate)) {
    notices.push(warning('Some column headers are duplicated. Duplicates were renamed, and their settings reset when data is replaced.'));
  }
  if (rows.length === 0) notices.push(warning('Only a header row was found. Add at least one row of data below the headers.'));

  const looksCommaSeparated = headers.length === 1 && [',', ';'].some((separator) => headerCells[0].includes(separator));
  if (looksCommaSeparated) notices.push(warning('Only one column was detected. Copy cells directly from Excel so that columns are separated by tabs.'));
  return notices;
}
