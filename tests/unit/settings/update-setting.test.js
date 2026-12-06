import { describe, expect, it } from 'vitest';
import { parseSpreadsheet } from '../../../src/parsing/parse-spreadsheet.js';
import { CHART_TYPES } from '../../../src/settings/chart-type.js';
import { createDefaultSettings, TEXT_FIELDS } from '../../../src/settings/default-settings.js';
import { isKnownSetting, updateSetting } from '../../../src/settings/update-setting.js';

const { columns } = parseSpreadsheet('Month\tRevenue\tMargin\nJan\t$1\t3%');
const settings = {
  ...createDefaultSettings(),
  pastedText: 'Month\tRevenue\tMargin\nJan\t$1\t3%',
  series: [{ column: 'Revenue', display: 'bar', color: '' }, { column: 'Margin', display: 'bar', color: '' }],
};

describe('updateSetting', () => {
  it('sets stackBars', () => {
    expect(updateSetting(settings, 'stackBars', true).stackBars).toBe(true);
  });

  it.each(TEXT_FIELDS)('sets the %s text', (field) => {
    expect(updateSetting(settings, field, 'Hello').text[field]).toBe('Hello');
  });

  it('changes one series display', () => {
    expect(updateSetting(settings, 'seriesDisplay', 'line', { column: 'Margin' }).series)
      .toEqual([{ column: 'Revenue', display: 'bar', color: '' }, { column: 'Margin', display: 'line', color: '' }]);
  });

  it('changes one series colour, accepting only hex colours', () => {
    expect(updateSetting(settings, 'seriesColor', '#00C85A', { column: 'Margin' }).series[1].color).toBe('#00c85a');
    expect(updateSetting(settings, 'seriesColor', 'red', { column: 'Margin' }).series[1].color).toBe('');
  });

  it('turns labels on at a position, or off, keeping the last position', () => {
    const inside = updateSetting(settings, 'seriesLabels', 'inside', { column: 'Revenue' });
    expect(inside.series[0]).toMatchObject({ showValues: true, labelPosition: 'inside' });
    const off = updateSetting(inside, 'seriesLabels', 'off', { column: 'Revenue' });
    expect(off.series[0]).toMatchObject({ showValues: false, labelPosition: 'inside' });
    expect(updateSetting(settings, 'seriesLabels', 'middle', { column: 'Revenue' }).series[0]).toEqual(settings.series[0]);
  });

  it('shows or hides the right axis', () => {
    expect(updateSetting(settings, 'showRightAxis', false).showRightAxis).toBe(false);
  });

  it('gives Bars + line the spreadsheet look: values on the line, right axis hidden', () => {
    const result = updateSetting(settings, 'chartType', CHART_TYPES.barsAndLine, { columns });
    expect(result.series.map((s) => [s.display, s.showValues])).toEqual([['bar', false], ['line', true]]);
    expect(result.showRightAxis).toBe(false);
    expect(updateSetting(result, 'chartType', CHART_TYPES.bars, { columns }).showRightAxis).toBe(true);
  });

  it('applies a chart type to the series', () => {
    const result = updateSetting(settings, 'chartType', CHART_TYPES.barsAndLine, { columns });
    expect(result.series.map((s) => s.display)).toEqual(['bar', 'line']);
  });

  it('never changes the settings it was given', () => {
    const snapshot = structuredClone(settings);
    updateSetting(settings, 'title', 'Changed');
    updateSetting(settings, 'seriesDisplay', 'off', { column: 'Revenue' });
    expect(settings).toEqual(snapshot);
  });

  it('rejects unknown and removed settings', () => {
    expect(isKnownSetting('stackBars')).toBe(true);
    expect(isKnownSetting('toString')).toBe(false);
    for (const removed of ['xAxisColumn', 'seriesAxis', 'seriesShowValues', 'transpose', 'showChart', 'show', 'colorScheme']) expect(isKnownSetting(removed)).toBe(false);
    expect(() => updateSetting(settings, 'nope', 1)).toThrow(/Unknown setting/);
  });
});
