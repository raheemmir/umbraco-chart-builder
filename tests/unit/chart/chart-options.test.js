import { describe, expect, it } from 'vitest';
import { axisStartsAtZero, buildChartOptions, VALUE_LABELS_PLUGIN_ID } from '../../../src/chart/chart-options.js';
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
