import { applyChartType, showsRightAxisFor } from './chart-type.js';
import { toHexColor } from './colors.js';
import { TEXT_FIELDS } from './default-settings.js';

const updateOneSeries = (settings, columnName, changes) => ({
  ...settings,
  series: settings.series.map((s) => (s.column === columnName ? { ...s, ...changes } : s)),
});

const SETTING_UPDATES = Object.freeze({
  stackBars: (settings, value) => ({ ...settings, stackBars: value }),
  showRightAxis: (settings, value) => ({ ...settings, showRightAxis: value === true }),
  chartType: (settings, value, { columns }) => ({
    ...settings,
    series: applyChartType(settings.series, columns, value),
    showRightAxis: showsRightAxisFor(value),
  }),
  seriesDisplay: (settings, value, { column }) => updateOneSeries(settings, column, { display: value }),
  seriesColor: (settings, value, { column }) => updateOneSeries(settings, column, { color: toHexColor(value) }),
  seriesShowValues: (settings, value, { column }) => updateOneSeries(settings, column, { showValues: value === true }),
  ...Object.fromEntries(TEXT_FIELDS.map((field) => [field, (settings, value) => ({ ...settings, text: { ...settings.text, [field]: value } })])),
});

export const isKnownSetting = (name) => Object.hasOwn(SETTING_UPDATES, name);

export function updateSetting(settings, name, value, context = {}) {
  if (!isKnownSetting(name)) throw new Error(`Unknown setting “${name}”.`);
  return SETTING_UPDATES[name](settings, value, context);
}
