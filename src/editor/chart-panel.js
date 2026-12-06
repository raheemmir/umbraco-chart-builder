import { TEXT_FIELDS } from '../settings/default-settings.js';
import { setChecked, setValue } from './form-controls.js';
import { renderSeriesList } from './series-list.js';

function checkRadioWithValue(group, value) {
  for (const radio of group.querySelectorAll('input')) setChecked(radio, radio.value === value);
}

export function renderChartPanel(view, { settings, spreadsheet, chartValue, chart, chartType, palette, allowCustomColors }) {
  const { controls, parts } = view;

  checkRadioWithValue(parts.chartTypes, chartType);

  parts.stackBarsOption.hidden = !chart?.canStackBars;
  setChecked(controls.stackBars, settings.stackBars);

  const hasRightAxis = Boolean(chart?.axes.right);
  parts.rightAxisOption.hidden = !hasRightAxis;
  setChecked(controls.showRightAxis, settings.showRightAxis !== false);

  for (const field of TEXT_FIELDS) setValue(controls[field], settings.text[field]);
  parts.rightAxisTitleField.hidden = !hasRightAxis || settings.showRightAxis === false;

  renderSeriesList(view, {
    settings,
    columns: spreadsheet.columns,
    colorByColumn: new Map(chartValue.series.map((s) => [s.name, s.color])),
    palette,
    allowCustomColors,
  });
}
