import { isChartable } from '../parsing/classify-columns.js';
import { DEFAULT_PALETTE, paletteColor, toHexColor } from './colors.js';
import { defaultSeriesFor } from './default-settings.js';

const seriesColumns = (columns) => columns.slice(1);

export function matchSeriesToColumns(series, columns) {
  return seriesColumns(columns).map((column) => {
    const saved = series.find((s) => s.column === column.name);
    if (!saved) return defaultSeriesFor(column);
    return isChartable(column) ? saved : { ...saved, display: 'off' };
  });
}

export function carrySeriesToNewData(series, previousColumns, nextColumns) {
  const isSameColumnAsBefore = (column) => {
    const before = previousColumns.find((previous) => previous.name === column.name);
    return Boolean(before && before.index > 0 && column.hasUniqueHeader && before.hasUniqueHeader && isChartable(before) === isChartable(column));
  };

  return seriesColumns(nextColumns).map((column) => {
    const saved = series.find((s) => s.column === column.name);
    return saved && isSameColumnAsBefore(column) ? { ...saved } : defaultSeriesFor(column);
  });
}

export function assignSeriesColors(series, columns, palette = DEFAULT_PALETTE) {
  let chartablePosition = 0;
  return series.map((s) => {
    const column = columns.find((c) => c.name === s.column);
    if (!column || !isChartable(column)) return s;
    const position = chartablePosition;
    chartablePosition += 1;
    return { ...s, color: toHexColor(s.color) || paletteColor(palette, position) };
  });
}
