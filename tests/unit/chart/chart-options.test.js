import { describe, expect, it } from 'vitest';
import {
  axisStartsAtZero, buildChartOptions, placeValueLabel, VALUE_LABELS_PLUGIN_ID,
} from '../../../src/chart/chart-options.js';
import { DEFAULT_CHART_THEME } from '../../../src/chart/chart-theme.js';

const series = (name, overrides = {}) => ({ name, display: 'bar', axis: 'left', unit: '$', values: [10, 20, null], color: '#111111', ...overrides });
const chart = (overrides = {}) => ({
  categories: ['Jan', 'Feb', 'Mar'],
  stackBars: false,
  axes: { left: { title: 'USD', unit: '$' }, right: null },
  series: [series('Revenue')],
  ...overrides,
});

const barsAndLine = chart({
  axes: { left: { title: 'USD', unit: '$' }, right: { title: 'Margin', unit: '%' } },
  series: [series('Revenue'), series('Margin', { display: 'line', axis: 'right', unit: '%', values: [4.1, 4, 4.5], color: '#222222' })],
});

describe('buildChartOptions', () => {
  it('returns a standard Chart.js config that new Chart() accepts', () => {
    const config = buildChartOptions(barsAndLine);
    expect(Object.keys(config).sort()).toEqual(['data', 'options', 'plugins', 'type']);
    expect(config.type).toBe('bar');
    expect(Object.keys(config.data).sort()).toEqual(['datasets', 'labels']);
    expect(config.options.responsive).toBe(true);
  });

  it('turns series into Chart.js datasets in their saved colours', () => {
    const { data } = buildChartOptions(barsAndLine, DEFAULT_CHART_THEME);
    expect(data.labels).toEqual(['Jan', 'Feb', 'Mar']);
    expect(data.datasets.map((d) => [d.label, d.type, d.yAxisID, d.backgroundColor])).toEqual([
      ['Revenue', 'bar', 'y', '#111111'], ['Margin', 'line', 'y1', '#222222'],
    ]);
    expect(data.datasets[0].data).toEqual([10, 20, null]);
  });

  it('draws lines in front of bars and keeps the legend in column order', () => {
    const { data, options } = buildChartOptions(barsAndLine);
    const [bar, line] = data.datasets;
    expect(line.order).toBeLessThan(bar.order);
    expect([{ datasetIndex: 1 }, { datasetIndex: 0 }].sort(options.plugins.legend.labels.sort)).toEqual([{ datasetIndex: 0 }, { datasetIndex: 1 }]);
  });

  it('puts the legend below the chart, centred, only when there are several series', () => {
    expect(buildChartOptions(barsAndLine).options.plugins.legend).toMatchObject({ display: true, position: 'bottom', align: 'center' });
    expect(buildChartOptions(chart()).options.plugins.legend.display).toBe(false);
  });

  it('adds a right-hand axis only when a series uses it', () => {
    expect(buildChartOptions(chart()).options.scales.y1).toBeUndefined();
    const { scales } = buildChartOptions(barsAndLine).options;
    expect(scales.y1).toMatchObject({ position: 'right', title: { display: true, text: 'Margin' } });
    expect(scales.x.title).toBeUndefined();
    expect(scales.y.ticks.callback(40)).toBe('$40');
    expect(scales.y1.ticks.callback(4.5)).toBe('4.5%');
  });

  it('hides the right axis when asked, keeping its scale for the line', () => {
    const hidden = { ...barsAndLine, axes: { ...barsAndLine.axes, right: { ...barsAndLine.axes.right, visible: false } } };
    const { scales } = buildChartOptions(hidden).options;
    expect(scales.y1.display).toBe(false);
    expect(scales.y.display).toBe(true);
    expect(buildChartOptions(barsAndLine).options.scales.y1.display).toBe(true);
  });

  it('sizes all chart text from the theme font size', () => {
    const labelled = { ...barsAndLine, series: [barsAndLine.series[0], { ...barsAndLine.series[1], showValues: true }] };
    const { options } = buildChartOptions(labelled, { ...DEFAULT_CHART_THEME, fontSize: 18 });
    expect([
      options.scales.x.ticks.font.size,
      options.scales.y.ticks.font.size,
      options.scales.y1.title.font.size,
      options.plugins.legend.labels.font.size,
      options.plugins.tooltip.titleFont.size,
      options.plugins.tooltip.bodyFont.size,
      options.plugins[VALUE_LABELS_PLUGIN_ID].fontSize,
    ]).toEqual([18, 18, 18, 18, 18, 18, 18]);
    expect(buildChartOptions(labelled).options.scales.x.ticks.font.size).toBe(12);
  });

  it('keeps room above value labels in step with the font size', () => {
    const labelled = { ...barsAndLine, series: [{ ...barsAndLine.series[0], showValues: true }] };
    const roomAt = (fontSize) => buildChartOptions(labelled, { ...DEFAULT_CHART_THEME, fontSize }).options.layout.padding.top;
    expect(roomAt(12)).toBe(22);
    expect(roomAt(18) - roomAt(12)).toBe(6);
  });

  it('leaves missing values out of the tooltip', () => {
    const { filter } = buildChartOptions(barsAndLine).options.plugins.tooltip;
    expect(filter({ parsed: { y: 12 } })).toBe(true);
    expect(filter({ parsed: { y: 0 } })).toBe(true);
    expect(filter({ parsed: { y: null } })).toBe(false);
  });

  it('colours the tooltip from the theme', () => {
    const theme = { ...DEFAULT_CHART_THEME, tooltipBackground: '#ffffff', tooltipTitleColor: '#111111', tooltipBodyColor: '#111111' };
    expect(buildChartOptions(barsAndLine, theme).options.plugins.tooltip).toMatchObject({ backgroundColor: '#ffffff', titleColor: '#111111', bodyColor: '#111111' });
    expect(buildChartOptions(barsAndLine).options.plugins.tooltip).toMatchObject({ backgroundColor: 'rgba(0, 0, 0, 0.8)', titleColor: '#fff', bodyColor: '#fff' });
  });

  it('marks series that show their values, and leaves room above them', () => {
    const labelled = { ...barsAndLine, series: [barsAndLine.series[0], { ...barsAndLine.series[1], showValues: true, decimals: 1 }] };
    const config = buildChartOptions(labelled);
    expect(config.data.datasets.map((d) => [d.showValues, d.decimals])).toEqual([[false, null], [true, 1]]);
    expect(config.plugins.map((plugin) => plugin.id)).toContain(VALUE_LABELS_PLUGIN_ID);
    expect(config.options.plugins[VALUE_LABELS_PLUGIN_ID]).toMatchObject({ color: DEFAULT_CHART_THEME.textColor, offset: 6 });
    expect(config.options.layout.padding.top).toBeGreaterThan(buildChartOptions(barsAndLine).options.layout.padding.top);
    const tooltipLabel = config.options.plugins.tooltip.callbacks.label;
    expect(tooltipLabel({ dataset: config.data.datasets[1], parsed: { y: 4 } })).toBe(' Margin: 4.0%');
  });

  it('stacks bars per axis but never stacks lines', () => {
    const stacked = chart({ stackBars: true, series: [series('A'), series('B'), series('C', { display: 'line' })] });
    const { data, options } = buildChartOptions(stacked);
    const [a, b, line] = data.datasets;
    expect(options.scales.y.stacked).toBe(true);
    expect(a.stack).toBe(b.stack);
    expect(line.stack).not.toBe(a.stack);
  });

  it('shows a legend only when there is more than one series', () => {
    expect(buildChartOptions(chart()).options.plugins.legend.display).toBe(false);
    expect(buildChartOptions(barsAndLine).options.plugins.legend.display).toBe(true);
  });

  it('shows line points only when there are few categories', () => {
    const manyDays = chart({ categories: Array.from({ length: 30 }, (_, day) => `Day ${day}`), series: [series('A', { display: 'line' })] });
    expect(buildChartOptions(barsAndLine).data.datasets[1].pointRadius).toBeGreaterThan(0);
    expect(buildChartOptions(manyDays).data.datasets[0].pointRadius).toBe(0);
  });
});

describe('axisStartsAtZero', () => {
  it('always starts at zero when the axis has bars', () => {
    expect(axisStartsAtZero(chart({ series: [series('A', { values: [90, 95] })] }), 'left')).toBe(true);
  });

  it('fits a line-only axis whose values are far from zero', () => {
    expect(axisStartsAtZero(barsAndLine, 'right')).toBe(false);
    expect(buildChartOptions(barsAndLine).options.scales.y1).toMatchObject({ beginAtZero: false, grace: '10%' });
  });

  it('starts a line-only axis at zero when its data is near zero', () => {
    const nearZero = chart({ series: [series('A', { display: 'line', values: [0, 17, 79] })] });
    expect(axisStartsAtZero(nearZero, 'left')).toBe(true);
    expect(buildChartOptions(nearZero).options.scales.y).toMatchObject({ beginAtZero: true, grace: 0 });
  });
});

describe('placeValueLabel', () => {
  const place = (type, position, value, element = { y: 100, base: 200, width: 40 }) => placeValueLabel({
    type, position, value, element: { width: 40, ...element }, offset: 6, insidePadding: 4, label: { width: 30, height: 12 },
  });

  it('puts line labels above or below the point', () => {
    expect(place('line', 'above', 5)).toEqual({ y: 94, baseline: 'bottom', inside: false });
    expect(place('line', 'below', 5)).toEqual({ y: 106, baseline: 'top', inside: false });
  });

  it('puts Outside bar labels beyond the end: above a positive bar, below a negative one', () => {
    expect(place('bar', 'outside', 5)).toEqual({ y: 94, baseline: 'bottom', inside: false });
    expect(place('bar', 'outside', -5, { y: 260, base: 200 })).toEqual({ y: 266, baseline: 'top', inside: false });
  });

  it('puts Inside bar labels just inside the end, either way up', () => {
    expect(place('bar', 'inside', 5)).toEqual({ y: 104, baseline: 'top', inside: true });
    expect(place('bar', 'inside', -5, { y: 260, base: 200 })).toEqual({ y: 256, baseline: 'bottom', inside: true });
  });

  it('puts Centre bar labels in the middle of the bar or segment', () => {
    expect(place('bar', 'centre', 5)).toEqual({ y: 150, baseline: 'middle', inside: true });
  });

  it('shows the label Outside when the bar is too narrow to hold it', () => {
    expect(place('bar', 'inside', 5, { y: 100, base: 200, width: 33 })).toEqual({ y: 94, baseline: 'bottom', inside: false });
    expect(place('bar', 'centre', 5, { y: 100, base: 200, width: 34 }).inside).toBe(true);
  });

  it('shows the label Outside when the bar is too short to hold it, so it never draws light text off the bar', () => {
    for (const position of ['inside', 'centre']) {
      expect(place('bar', position, 0, { y: 200, base: 200 })).toEqual({ y: 194, baseline: 'bottom', inside: false });
      expect(place('bar', position, 1, { y: 181, base: 200 })).toEqual({ y: 175, baseline: 'bottom', inside: false });
      expect(place('bar', position, 1, { y: 180, base: 200 }).inside).toBe(true);
      expect(place('bar', position, -1, { y: 210, base: 200 })).toEqual({ y: 216, baseline: 'top', inside: false });
    }
  });
});

describe('label positions in the config', () => {
  it('gives each dataset its position, falling back to the type’s default', () => {
    const labelled = chart({
      series: [series('Revenue', { showValues: true, labelPosition: 'inside' }), series('Margin', { display: 'line', showValues: true, labelPosition: 'inside' })],
    });
    expect(buildChartOptions(labelled).data.datasets.map((d) => d.labelPosition)).toEqual(['inside', 'above']);
    expect(buildChartOptions(chart()).data.datasets[0].labelPosition).toBe('outside');
  });

  it('leaves room between the plot and the x-axis labels only when labels can sit below the data', () => {
    const tickPadding = (overrides) => buildChartOptions(chart({ series: [series('Revenue', { showValues: true, ...overrides })] })).options.scales.x.ticks.padding;
    expect(tickPadding({})).toBe(3);
    expect(tickPadding({ values: [5, -2, null] })).toBe(22);
    expect(tickPadding({ values: [5, -2, null], showValues: false })).toBe(3);
    expect(tickPadding({ display: 'line', labelPosition: 'below' })).toBe(22);
    expect(tickPadding({ display: 'line', labelPosition: 'above' })).toBe(3);
  });

  it('leaves room above the chart only for labels drawn above the data', () => {
    const top = (labelPosition) => buildChartOptions(chart({ series: [series('Revenue', { showValues: true, labelPosition })] })).options.layout.padding.top;
    expect(top('outside')).toBe(22);
    expect(top('inside')).toBe(4);
    expect(top('centre')).toBe(4);
  });
});
