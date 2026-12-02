import { isChartable, unitOf } from '../parsing/classify-columns.js';

export const CHART_TYPES = Object.freeze({
  bars: 'bars',
  lines: 'lines',
  barsAndLine: 'bars-and-line',
});

const findColumn = (columns, name) => columns.find((column) => column.name === name);

function seriesTheChartTypeChanges(series, columns) {
  const chartable = series.filter((s) => isChartable(findColumn(columns, s.column)));
  const shown = chartable.filter((s) => s.display !== 'off');
  return shown.length > 0 ? shown : chartable;
}

function barsAndLineDisplays(affected, columns) {
  const unitOfSeries = (s) => unitOf(findColumn(columns, s.column));
  const [first, ...rest] = affected;
  const hasOtherUnits = rest.some((s) => unitOfSeries(s) !== unitOfSeries(first));
  const displayFor = (s) => {
    if (s === first) return 'bar';
    if (!hasOtherUnits) return 'line';
    return unitOfSeries(s) === unitOfSeries(first) ? 'bar' : 'line';
  };
  return new Map(affected.map((s) => [s.column, displayFor(s)]));
}

export function applyChartType(series, columns, chartType) {
  const affected = seriesTheChartTypeChanges(series, columns);
  if (affected.length === 0) return series;

  const displays = chartType === CHART_TYPES.barsAndLine
    ? barsAndLineDisplays(affected, columns)
    : new Map(affected.map((s) => [s.column, chartType === CHART_TYPES.lines ? 'line' : 'bar']));
  const showsValues = (display) => chartType === CHART_TYPES.barsAndLine && display === 'line';
  return series.map((s) => {
    if (!displays.has(s.column)) return s;
    const display = displays.get(s.column);
    return { ...s, display, showValues: showsValues(display) };
  });
}

export const showsRightAxisFor = (chartType) => chartType !== CHART_TYPES.barsAndLine;

const sameDisplays = (a, b) => a.every((s, index) => s.display === b[index].display);

export function detectChartType(series, columns) {
  const isShown = (s) => s.display !== 'off' && isChartable(findColumn(columns, s.column));
  if (!series.some(isShown)) return null;
  const matching = Object.values(CHART_TYPES).find((chartType) => sameDisplays(applyChartType(series, columns, chartType), series));
  return matching ?? 'custom';
}
