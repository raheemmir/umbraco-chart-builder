import { describe, expect, it } from 'vitest';
import { readEditorConfig } from '../../../src/editor/editor-config.js';
import { DEFAULT_PALETTE } from '../../../src/settings/colors.js';

describe('readEditorConfig', () => {
  it('reads the palette Umbraco 17 stores', () => {
    expect(readEditorConfig({ colors: [{ label: 'Green', value: '#00C85A' }, { label: '', value: '#0b1f3a' }] }).palette).toEqual(['#00c85a', '#0b1f3a']);
  });

  it('reads the palette Umbraco 13 stores, without #', () => {
    expect(readEditorConfig({ colors: [{ value: '00c85a', label: 'Green' }, { value: 'f5b700' }] }).palette).toEqual(['#00c85a', '#f5b700']);
  });

  it('reads plain lists, drops invalid and repeated colours, and falls back to the built-in palette', () => {
    expect(readEditorConfig({ colors: '#00c85a, nope, #00C85A, #abc' }).palette).toEqual(['#00c85a', '#abc']);
    expect(readEditorConfig({ colors: [] }).palette).toEqual(DEFAULT_PALETTE);
    expect(readEditorConfig(undefined).palette).toEqual(DEFAULT_PALETTE);
  });

  it('reads the custom colours switch from either Umbraco version', () => {
    for (const on of [true, '1', 1, 'true']) expect(readEditorConfig({ allowCustomColors: on }).allowCustomColors).toBe(true);
    for (const off of [false, '0', 0, '', undefined]) expect(readEditorConfig({ allowCustomColors: off }).allowCustomColors).toBe(false);
  });
});
