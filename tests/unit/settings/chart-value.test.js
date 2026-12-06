import { describe, expect, it } from 'vitest';
import { LABEL_POSITIONS, LABEL_POSITIONS_FOR_TYPE, resolveLabelPosition } from '../../../src/settings/chart-value.js';

describe('label positions', () => {
  it('offers Outside, Inside and Centre for bars, and Above and Below for lines', () => {
    expect(LABEL_POSITIONS_FOR_TYPE.bar).toEqual(['outside', 'inside', 'centre']);
    expect(LABEL_POSITIONS_FOR_TYPE.line).toEqual(['above', 'below']);
  });

  it('keeps a position the series type offers', () => {
    expect(resolveLabelPosition('bar', LABEL_POSITIONS.centre)).toBe('centre');
    expect(resolveLabelPosition('line', LABEL_POSITIONS.below)).toBe('below');
  });

  it('falls back to the type’s first position for none, or one from the other type', () => {
    expect(resolveLabelPosition('bar', null)).toBe('outside');
    expect(resolveLabelPosition('line', null)).toBe('above');
    expect(resolveLabelPosition('line', LABEL_POSITIONS.inside)).toBe('above');
    expect(resolveLabelPosition('bar', LABEL_POSITIONS.below)).toBe('outside');
  });

  it('has no position for a series that is off', () => {
    expect(resolveLabelPosition('off', LABEL_POSITIONS.above)).toBeNull();
  });
});
