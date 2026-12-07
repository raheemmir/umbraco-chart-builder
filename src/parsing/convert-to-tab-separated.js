import Papa from 'papaparse';
import { isBlank, unifyLineEndings } from './text.js';

const BYTE_ORDER_MARK = '﻿';
const TAB = '\t';
const COMMA = ',';
const NEWLINE = '\n';

const warning = (text) => ({ level: 'warning', text });

export function gridToTabSeparated(grid) {
  return Papa.unparse(grid, { delimiter: TAB, newline: NEWLINE });
}

export function csvToTabSeparated(csvText) {
  const text = csvText.startsWith(BYTE_ORDER_MARK) ? csvText.slice(BYTE_ORDER_MARK.length) : csvText;
  if (isBlank(text)) return { text: '', notices: [warning('The CSV file is empty.')] };

  const { data, errors } = Papa.parse(unifyLineEndings(text), { delimiter: COMMA, newline: NEWLINE });
  const notices = errors.some((error) => error.type === 'Quotes')
    ? [warning('Some quotation marks in the CSV file could not be matched. Check cells that contain quotes.')]
    : [];
  return { text: gridToTabSeparated(data), notices };
}
