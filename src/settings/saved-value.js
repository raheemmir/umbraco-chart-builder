import { isChartable, unitOf } from '../parsing/classify-columns.js';
import { gridToTabSeparated } from '../parsing/convert-to-tab-separated.js';
import { parseSpreadsheet } from '../parsing/parse-spreadsheet.js';
import { writeNumberCell } from '../parsing/write-cell.js';
import { readChartValue, SAVED_VALUE_VERSION } from './chart-value.js';
import { DEFAULT_PALETTE } from './colors.js';
import { assignSeriesColors, matchSeriesToColumns } from './series-settings.js';

export function toChartValue(settings, { spreadsheet = parseSpreadsheet(settings.pastedText), palette = DEFAULT_PALETTE } = {}) {
  const { columns, rows } = spreadsheet;
  const [labelColumn] = columns;
  const series = assignSeriesColors(matchSeriesToColumns(settings.series, columns), columns, palette)
    .map((s) => ({ settings: s, column: columns.find((column) => column.name === s.column) }))
    .filter(({ column }) => column && isChartable(column));

  return {
    version: SAVED_VALUE_VERSION,
    title: settings.text.title,
    description: settings.text.description,
    source: settings.text.source,
    labelColumn: labelColumn?.name ?? '',
    labels: labelColumn ? rows.map((row) => row[labelColumn.index] ?? '') : [],
    series: series.map(({ settings: s, column }) => ({
      name: column.name,
      type: s.display,
      color: s.color,
      unit: unitOf(column),
      decimals: column.decimals,
      showValues: s.showValues === true,
      labelPosition: s.labelPosition ?? null,
      values: column.values,
    })),
    stacked: settings.stackBars,
    axes: {
      left: { title: settings.text.axisTitle, visible: true },
      right: { title: settings.text.rightAxisTitle, visible: settings.showRightAxis !== false },
    },
  };
}

export function writeSavedValue(settings, options) {
  if (!settings.pastedText?.trim()) return '';
  return JSON.stringify(toChartValue(settings, options));
}

function chartValueToGrid(chart) {
  if (chart.labels.length === 0 && chart.series.length === 0) return [];
  const rowCount = Math.max(chart.labels.length, ...chart.series.map((s) => s.values.length));
  const header = [chart.labelColumn, ...chart.series.map((s) => s.name)];
  const rows = Array.from({ length: rowCount }, (_, rowIndex) => [
    chart.labels[rowIndex] ?? '',
    ...chart.series.map((s) => writeNumberCell(s.values[rowIndex] ?? null, s.unit, s.decimals ?? 0)),
  ]);
  return [header, ...rows];
}

function settingsFromChartValue(chart) {
  const grid = chartValueToGrid(chart);
  return {
    pastedText: grid.length > 0 ? gridToTabSeparated(grid) : '',
    series: chart.series.map((s) => ({ column: s.name, display: s.type, color: s.color, showValues: s.showValues, labelPosition: s.labelPosition })),
    stackBars: chart.stacked,
    showRightAxis: chart.axes.right.visible,
    text: {
      title: chart.title,
      description: chart.description,
      source: chart.source,
      axisTitle: chart.axes.left.title,
      rightAxisTitle: chart.axes.right.title,
    },
  };
}

export function readSavedValue(savedValue) {
  const { chart, notices } = readChartValue(savedValue);
  return { settings: settingsFromChartValue(chart), notices };
}
