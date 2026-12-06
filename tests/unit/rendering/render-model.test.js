import { describe, expect, it } from 'vitest';
import { chooseAxis, describeChart, toRenderModel } from '../../../src/rendering/render-model.js';

const value = (overrides = {}) => JSON.stringify({
  version: 1,
  title: 'Sales and satisfaction',
  description: 'Monthly',
  source: 'Report',
  labelColumn: 'Month',
  labels: ['Jul', 'Aug', 'Sep'],
  series: [
    { name: 'Sales', type: 'bar', color: '#00c85a', unit: '$', values: [48.5, 52, null] },
    { name: 'Satisfaction', type: 'line', color: '#0b1f3a', unit: '%', values: [82.4, 83, 85.1] },
    { name: 'Costs', type: 'off', color: '#f5b700', unit: '$', values: [1, 2, 3] },
  ],
  stacked: false,
  axes: { left: { title: '$ thousands' }, right: { title: 'Satisfaction' } },
  ...overrides,
});

describe('toRenderModel', () => {
  it('carries the text', () => {
    expect(toRenderModel(value())).toMatchObject({ title: 'Sales and satisfaction', description: 'Monthly', source: 'Report', noChartReason: '', warnings: [] });
  });

  it('describes the shown series in their saved colours, with a unit-based axis', () => {
    const { chart } = toRenderModel(value());
    expect(chart.categories).toEqual(['Jul', 'Aug', 'Sep']);
    expect(chart.labelColumn).toBe('Month');
    expect(chart.series).toEqual([
      { name: 'Sales', display: 'bar', axis: 'left', unit: '$', decimals: null, showValues: false, labelPosition: 'outside', values: [48.5, 52, null], color: '#00c85a' },
      { name: 'Satisfaction', display: 'line', axis: 'right', unit: '%', decimals: null, showValues: false, labelPosition: 'above', values: [82.4, 83, 85.1], color: '#0b1f3a' },
    ]);
    expect(chart.axes).toEqual({ left: { title: '$ thousands', unit: '$', visible: true }, right: { title: 'Satisfaction', unit: '%', visible: true } });
  });

  it('passes on values shown on points, decimal places and a hidden right axis', () => {
    const saved = JSON.parse(value());
    saved.series[1] = { ...saved.series[1], showValues: true, decimals: 1 };
    saved.axes.right.visible = false;
    const { chart } = toRenderModel(JSON.stringify(saved));
    expect(chart.series[1]).toMatchObject({ showValues: true, decimals: 1 });
    expect(chart.axes.right.visible).toBe(false);
  });

  it('stacks bars only when two or more shown series are bars', () => {
    const bar = (name, type = 'bar') => ({ name, type, color: '#111111', unit: '$', values: [1, 2, 3] });
    const chartFor = (series) => toRenderModel(value({ stacked: true, series })).chart;
    expect(chartFor([bar('A'), bar('B')])).toMatchObject({ canStackBars: true, stackBars: true });
    expect(chartFor([bar('A'), bar('B', 'line')])).toMatchObject({ canStackBars: false, stackBars: false });
    expect(chartFor([bar('A'), bar('B', 'off')])).toMatchObject({ canStackBars: false, stackBars: false });
    expect(toRenderModel(value({ stacked: false, series: [bar('A'), bar('B')] })).chart).toMatchObject({ canStackBars: true, stackBars: false });
  });

  it('keeps every series on the left axis when they share a unit', () => {
    const { chart } = toRenderModel(value({ series: [
      { name: 'A', type: 'bar', color: '#111111', unit: '$', values: [1, 2, 3] },
      { name: 'B', type: 'line', color: '#222222', unit: '$', values: [3, 2, 1] },
    ] }));
    expect(chart.series.map((s) => s.axis)).toEqual(['left', 'left']);
    expect(chart.axes.right).toBeNull();
  });

  it('explains why there is no chart', () => {
    expect(toRenderModel(value({ series: [{ name: 'A', type: 'off', unit: '', values: [1, 2, 3] }] })).noChartReason).toMatch(/All series are off/);
    expect(toRenderModel(value({ series: [] })).noChartReason).toMatch(/No numeric columns/);
    expect(toRenderModel(value({ labels: [] })).noChartReason).toMatch(/header row/);
  });

  it('returns an empty model for an empty value and never throws on bad input', () => {
    expect(toRenderModel('')).toMatchObject({ chart: null, warnings: [] });
    expect(toRenderModel('{broken').warnings[0]).toMatch(/not a Chart Builder chart/);
  });

});

describe('describeChart', () => {
  it('returns null when there is nothing to draw', () => {
    expect(describeChart({ labels: [], series: [], stacked: false, axes: { left: { title: '' }, right: { title: '' } } })).toBeNull();
  });
});

describe('chooseAxis', () => {
  it('compares a series’ unit with the first shown series', () => {
    expect(chooseAxis('$', '$')).toBe('left');
    expect(chooseAxis('%', '$')).toBe('right');
  });
});
