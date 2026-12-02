import { describe, expect, it } from 'vitest';
import { parseSpreadsheet } from '../../../src/parsing/parse-spreadsheet.js';
import { DEFAULT_PALETTE, toHexColor } from '../../../src/settings/colors.js';
import { assignSeriesColors } from '../../../src/settings/series-settings.js';

describe('toHexColor', () => {
  it('accepts hex colours with or without #, in lower case', () => {
    expect(toHexColor('#00C85A')).toBe('#00c85a');
    expect(toHexColor('00c85a')).toBe('#00c85a');
    expect(toHexColor('#abc')).toBe('#abc');
    expect(toHexColor('#00c85a80')).toBe('#00c85a80');
  });

  it('rejects anything else', () => {
    for (const value of ['red', '#12', '#ggg', 'rgb(0,0,0)', '', null, undefined, 12]) expect(toHexColor(value)).toBe('');
  });
});

describe('assignSeriesColors', () => {
  const { columns } = parseSpreadsheet('Month\tA\tNote\tB\tC\nJan\t1\tx\t2\t3');
  const series = [
    { column: 'A', display: 'bar', color: '' },
    { column: 'Note', display: 'off', color: '' },
    { column: 'B', display: 'off', color: '#123456' },
    { column: 'C', display: 'line', color: '' },
  ];

  it('gives chartable series without a colour the palette colour for their position', () => {
    expect(assignSeriesColors(series, columns, ['#a00', '#0a0', '#00a']).map((s) => s.color)).toEqual(['#a00', '', '#123456', '#00a']);
  });

  it('cycles through the palette and uses the built-in one by default', () => {
    expect(assignSeriesColors(series, columns, ['#a00']).map((s) => s.color)).toEqual(['#a00', '', '#123456', '#a00']);
    expect(assignSeriesColors(series, columns)[0].color).toBe(DEFAULT_PALETTE[0]);
  });
});
