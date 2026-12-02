import { classifyColumns } from './classify-columns.js';
import { parseNumber } from './parse-number.js';
import { parseTable } from './parse-table.js';
import { NUMBER_FORMAT } from './number-format.js';
import { isBlank } from './text.js';

const FIRST_ROW_LOOKS_LIKE_DATA = {
  level: 'warning',
  text: 'The first row looks like data rather than column headers. Add a header row (for example Month, Revenue) above the data.',
};

function isFormattedNumber(cellText) {
  const parsed = parseNumber(cellText);
  if (parsed.kind !== 'number') return false;
  const hasFormatting = [NUMBER_FORMAT.decimalPoint, NUMBER_FORMAT.thousandsSeparator].some((mark) => cellText.includes(mark));
  return parsed.unit !== '' || parsed.value < 0 || hasFormatting;
}

export function firstRowLooksLikeData(headerCells) {
  const labelled = headerCells.filter((cell) => !isBlank(cell));
  const formattedNumbers = labelled.filter(isFormattedNumber);
  return formattedNumbers.length > 0 && formattedNumbers.length * 2 >= labelled.length;
}

export function parseSpreadsheet(tabSeparatedText) {
  const table = parseTable(tabSeparatedText);
  const { columns, notices } = classifyColumns(table.headers, table.rows);
  const headerNotices = firstRowLooksLikeData(table.headerCells) ? [FIRST_ROW_LOOKS_LIKE_DATA] : [];
  return {
    headers: table.headers,
    rows: table.rows,
    columns,
    notices: [...table.notices, ...headerNotices, ...notices],
  };
}

export const hasData = (spreadsheet) => spreadsheet.headers.length > 0;
