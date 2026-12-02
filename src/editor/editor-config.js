import { DEFAULT_PALETTE, toHexColor } from '../settings/colors.js';

const SWITCHED_ON_TEXTS = Object.freeze(['1', 'true', 'yes', 'on']);
const LIST_SEPARATOR = ',';

const colorOf = (item) => toHexColor(item !== null && typeof item === 'object' ? item.value ?? item.color : item);

function readPalette(colors) {
  const items = Array.isArray(colors) ? colors : String(colors ?? '').split(LIST_SEPARATOR);
  const palette = [...new Set(items.map(colorOf).filter(Boolean))];
  return palette.length > 0 ? palette : [...DEFAULT_PALETTE];
}

const isSwitchedOn = (value) => value === true || value === 1 || SWITCHED_ON_TEXTS.includes(String(value ?? '').trim().toLowerCase());

export function readEditorConfig(config) {
  return {
    palette: readPalette(config?.colors),
    allowCustomColors: isSwitchedOn(config?.allowCustomColors),
  };
}
