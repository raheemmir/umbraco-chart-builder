import { parseNumber, REJECTION_REASONS } from './parse-number.js';

const EXAMPLES_PER_WARNING = 3;

const WHY_NOT_A_NUMBER = Object.freeze({
  [REJECTION_REASONS.unrecognisedText]: (detail) => `“${detail}” isn't recognised`,
  [REJECTION_REASONS.misplacedComma]: () => 'commas must separate groups of three digits',
  [REJECTION_REASONS.misplacedDecimalPoint]: () => 'misplaced decimal point',
  [REJECTION_REASONS.tooManyDecimalPoints]: () => 'more than one decimal point',
  [REJECTION_REASONS.spaceInsideNumber]: () => 'space inside the number',
  [REJECTION_REASONS.conflictingSigns]: () => 'more than one minus sign',
  [REJECTION_REASONS.conflictingUnits]: () => 'more than one unit',
  [REJECTION_REASONS.unbalancedParentheses]: () => 'unbalanced parentheses',
});

const NUMBER_FORMAT_PROBLEMS = Object.freeze([
  REJECTION_REASONS.misplacedComma,
  REJECTION_REASONS.misplacedDecimalPoint,
  REJECTION_REASONS.tooManyDecimalPoints,
  REJECTION_REASONS.spaceInsideNumber,
  REJECTION_REASONS.conflictingSigns,
  REJECTION_REASONS.conflictingUnits,
  REJECTION_REASONS.unbalancedParentheses,
]);

const hasNumberFormatProblem = (parsedCell) => NUMBER_FORMAT_PROBLEMS.includes(parsedCell.reason);

export const isChartable = (column) => column?.kind === 'numeric';

export const unitOf = (column) => (isChartable(column) && column.units.length === 1 ? column.units[0] : '');

export function decideColumnKind({ number, text }) {
  if (number + text === 0) return 'empty';
  if (number > 0 && number >= text) return 'numeric';
  return 'text';
}

function countCellKinds(parsedCells) {
  const counts = { number: 0, missing: 0, text: 0 };
  for (const { kind } of parsedCells) counts[kind] += 1;
  return counts;
}

function describeExample(cellText, parsedCell) {
  const explain = WHY_NOT_A_NUMBER[parsedCell.reason];
  return explain ? `“${cellText}”: ${explain(parsedCell.detail)}` : `“${cellText}”`;
}

function listExamples(cells, parsedCells, isExample) {
  const examples = new Map();
  cells.forEach((cellText, row) => {
    if (isExample(parsedCells[row]) && !examples.has(cellText)) examples.set(cellText, describeExample(cellText, parsedCells[row]));
  });
  const described = [...examples.values()];
  const shown = described.slice(0, EXAMPLES_PER_WARNING).join(', ');
  return described.length > EXAMPLES_PER_WARNING ? `${shown}, …` : shown;
}

function columnNotices(column, cells, parsedCells, counts) {
  const name = `“${column.name}”`;
  const notices = [];

  const malformedCount = parsedCells.filter(hasNumberFormatProblem).length;
  const looksNumeric = malformedCount > 0 && malformedCount + counts.number >= counts.text - malformedCount;
  if (column.kind === 'text' && looksNumeric) {
    const examples = listExamples(cells, parsedCells, hasNumberFormatProblem);
    notices.push({ level: 'warning', text: `${name} has numbers that couldn't be read (${examples}). Write numbers like 1,234.56. This column can't be charted.` });
  }
  if (column.kind === 'numeric' && counts.text > 0) {
    const values = counts.text === 1 ? 'value' : 'values';
    notices.push({ level: 'warning', text: `${name} has ${counts.text} non-numeric ${values} (${listExamples(cells, parsedCells, (cell) => cell.kind === 'text')}) that will be shown as gaps.` });
  }
  if (column.kind === 'numeric' && column.units.length > 1) {
    const units = column.units.map((unit) => unit || 'plain numbers').join(', ');
    notices.push({ level: 'warning', text: `${name} mixes units (${units}). Check that the values are comparable.` });
  }
  return notices;
}

function classifyColumn(header, index, rows) {
  const cells = rows.map((row) => row[index]);
  const parsedCells = cells.map(parseNumber);
  const counts = countCellKinds(parsedCells);
  const kind = decideColumnKind(counts);
  const column = {
    name: header.name,
    index,
    hasUniqueHeader: header.hasUniqueHeader,
    kind,
    units: [...new Set(parsedCells.filter((cell) => cell.kind === 'number').map((cell) => cell.unit))],
    decimals: Math.max(0, ...parsedCells.filter((cell) => cell.kind === 'number').map((cell) => cell.decimals)),
    values: parsedCells.map((cell) => (kind === 'numeric' ? cell.value : null)),
  };
  return { column, notices: columnNotices(column, cells, parsedCells, counts) };
}

export function classifyColumns(headers, rows) {
  const classified = headers.map((header, index) => classifyColumn(header, index, rows));
  return { columns: classified.map((c) => c.column), notices: classified.flatMap((c) => c.notices) };
}
