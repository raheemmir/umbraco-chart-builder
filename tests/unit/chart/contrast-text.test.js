import { describe, expect, it } from 'vitest';
import { contrastTextColor, relativeLuminance } from '../../../src/chart/contrast-text.js';

const colors = { light: '#ffffff', dark: '#000000' };

describe('contrastTextColor', () => {
  it('reads luminance from hex colours', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1);
    expect(relativeLuminance('red')).toBeNull();
    expect(relativeLuminance('#zzzzzz')).toBeNull();
  });

  it('uses light text on dark bars and dark text on light ones', () => {
    expect(contrastTextColor('#0b1f3a', colors)).toBe('#ffffff');
    expect(contrastTextColor('#3b6fe0', colors)).toBe('#ffffff');
    expect(contrastTextColor('#f5b700', colors)).toBe('#000000');
    expect(contrastTextColor('#e8ecf2', colors)).toBe('#000000');
  });

  it('falls back to dark text for colours it cannot read', () => {
    expect(contrastTextColor('rgba(0,0,0,0.5)', colors)).toBe('#000000');
  });
});
