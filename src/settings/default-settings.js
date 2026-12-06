import { isChartable } from '../parsing/classify-columns.js';

export const TEXT_FIELDS = Object.freeze(['title', 'description', 'source', 'axisTitle', 'rightAxisTitle']);

const createEmptyText = () => Object.fromEntries(TEXT_FIELDS.map((field) => [field, '']));

export const createDefaultSettings = () => ({
  pastedText: '',
  series: [],
  stackBars: false,
  showRightAxis: true,
  text: createEmptyText(),
});

export const defaultSeriesFor = (column) => ({
  column: column.name,
  display: isChartable(column) ? 'bar' : 'off',
  color: '',
  showValues: false,
  labelPosition: null,
});
