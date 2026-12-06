import { describe, expect, it } from 'vitest';
import { createDefaultSettings } from '../../../src/settings/default-settings.js';
import { readChartValue, SAVED_VALUE_VERSION } from '../../../src/settings/chart-value.js';
import { readSavedValue, toChartValue, writeSavedValue } from '../../../src/settings/saved-value.js';

const PASTED = 'Month\tSales\tShare\tNote\nJan\t$1,200\t40.0%\tok\nFeb\tN/A\t31.5%\tok';
const settings = {
  ...createDefaultSettings(),
  pastedText: PASTED,
  series: [
    { column: 'Sales', display: 'bar', color: '#00c85a', showValues: false, labelPosition: null },
    { column: 'Share', display: 'line', color: '', showValues: true, labelPosition: 'below' },
    { column: 'Note', display: 'off', color: '', showValues: false, labelPosition: null },
  ],
  stackBars: true,
  showRightAxis: false,
  text: { title: 'T', description: 'D', source: 'S', axisTitle: 'L', rightAxisTitle: 'R' },
};

const VALUE = {
  version: SAVED_VALUE_VERSION,
  title: 'T',
  description: 'D',
  source: 'S',
  labelColumn: 'Month',
  labels: ['Jan', 'Feb'],
  series: [
    { name: 'Sales', type: 'bar', color: '#00c85a', unit: '$', decimals: 0, showValues: false, labelPosition: null, values: [1200, null] },
    { name: 'Share', type: 'line', color: '#0b1f3a', unit: '%', decimals: 1, showValues: true, labelPosition: 'below', values: [40, 31.5] },
  ],
  stacked: true,
  axes: { left: { title: 'L', visible: true }, right: { title: 'R', visible: false } },
};

describe('writeSavedValue', () => {
  it('stores the chart: labels, numbers, colours and types, ready for anyone to read', () => {
    expect(JSON.parse(writeSavedValue(settings, { palette: ['#aaaaaa', '#0b1f3a'] }))).toEqual(VALUE);
  });

  it('fills series without a colour from the palette', () => {
    expect(toChartValue(settings).series[1].color).toMatch(/^#/);
  });

  it('saves an empty string when there is no data, so Umbraco treats the property as empty', () => {
    expect(writeSavedValue(createDefaultSettings())).toBe('');
  });
});

describe('readSavedValue', () => {
  it('rebuilds the editor’s table from the saved chart', () => {
    const { settings: read, notices } = readSavedValue(JSON.stringify(VALUE));
    expect(read.pastedText).toBe('Month\tSales\tShare\nJan\t$1,200\t40.0%\nFeb\t\t31.5%');
    expect(read.series).toEqual([
      { column: 'Sales', display: 'bar', color: '#00c85a', showValues: false, labelPosition: null },
      { column: 'Share', display: 'line', color: '#0b1f3a', showValues: true, labelPosition: 'below' },
    ]);
    expect(read.stackBars).toBe(true);
    expect(read.showRightAxis).toBe(false);
    expect(read.text).toEqual(settings.text);
    expect(notices).toEqual([]);
  });

  it('writes back exactly the value it read', () => {
    const { settings: read } = readSavedValue(JSON.stringify(VALUE));
    expect(JSON.parse(writeSavedValue(read))).toEqual(VALUE);
  });

  it('returns defaults for an empty property', () => {
    expect(readSavedValue('').settings).toEqual(createDefaultSettings());
    expect(readSavedValue(null).settings).toEqual(createDefaultSettings());
    expect(readSavedValue('').notices).toEqual([]);
  });

  it('starts empty, with an error, for anything that is not a chart', () => {
    for (const notAChart of ['A\tB\n1\t2', '{broken', '[1,2]', JSON.stringify({ version: 0, labels: ['a'] }), JSON.stringify({ version: '1', labels: ['a'] }), JSON.stringify({ data: 'A\tB' })]) {
      const { settings: read, notices } = readSavedValue(notAChart);
      expect(read).toEqual(createDefaultSettings());
      expect(notices[0]).toMatchObject({ level: 'error', text: expect.stringMatching(/not a Chart Builder chart/) });
    }
  });

  it('accepts a value Umbraco has already parsed into an object', () => {
    expect(readSavedValue(VALUE).settings.series).toHaveLength(2);
  });
});

describe('readChartValue', () => {
  it('cleans up malformed fields instead of failing', () => {
    const { chart, notices } = readChartValue(JSON.stringify({
      version: 99, title: 5, labels: ['a', 2, null], stacked: 'yes', axes: 'x',
      series: [{ name: 'A', type: 'pie', color: 'red', unit: 1, labelPosition: 'middle', values: [1, '2', null, Infinity] }, null, { type: 'bar' }],
    }), { palette: ['#123456'] });
    expect(chart.title).toBe('');
    expect(chart.labels).toEqual(['a', '2', '']);
    expect(chart.stacked).toBe(false);
    expect(chart.axes).toEqual({ left: { title: '', visible: true }, right: { title: '', visible: true } });
    expect(chart.series).toEqual([{ name: 'A', type: 'bar', color: '#123456', unit: '', decimals: null, showValues: false, labelPosition: null, values: [1, null, null, null] }]);
    expect(notices[0].text).toMatch(/newer version/);
  });
});

describe('the shared saved-chart fixture', () => {
  it('is what the editor writes, so the C# reader is tested against real output', async () => {
    const { readFileSync } = await import('node:fs');
    const { FIXTURE_PALETTE, FIXTURE_SETTINGS } = await import('../fixtures/chart-value-v1.settings.js');
    const fixture = JSON.parse(readFileSync(new URL('../fixtures/chart-value-v1.json', import.meta.url), 'utf8'));
    expect(JSON.parse(writeSavedValue(FIXTURE_SETTINGS, { palette: FIXTURE_PALETTE }))).toEqual(fixture);
  });
});
