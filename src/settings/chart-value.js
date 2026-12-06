import { DEFAULT_PALETTE, paletteColor, toHexColor } from './colors.js';

export const SAVED_VALUE_VERSION = 1;
const SERIES_TYPES = Object.freeze(['bar', 'line', 'off']);

export const LABEL_POSITIONS = Object.freeze({
  outside: 'outside',
  inside: 'inside',
  centre: 'centre',
  above: 'above',
  below: 'below',
});

export const LABEL_POSITIONS_FOR_TYPE = Object.freeze({
  bar: Object.freeze([LABEL_POSITIONS.outside, LABEL_POSITIONS.inside, LABEL_POSITIONS.centre]),
  line: Object.freeze([LABEL_POSITIONS.above, LABEL_POSITIONS.below]),
});

export function resolveLabelPosition(type, position) {
  const allowed = LABEL_POSITIONS_FOR_TYPE[type];
  if (!allowed) return null;
  return allowed.includes(position) ? position : allowed[0];
}

const MAXIMUM_DECIMALS = 10;
const UNREADABLE_NOTICE = { level: 'error', text: 'The saved value is not a Chart Builder chart and could not be read.' };
const NEWER_VERSION_NOTICE = { level: 'warning', text: 'This value was saved by a newer version of the editor. Some settings may be ignored.' };

const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const stringOr = (value, fallback) => (typeof value === 'string' ? value : fallback);
const oneOf = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

export const toSavedValueText = (value) => {
  if (value === null || value === undefined) return '';
  return typeof value === 'string' ? value : JSON.stringify(value);
};

function tryParseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function normalizeChartValue(saved, palette = DEFAULT_PALETTE) {
  const source = isPlainObject(saved) ? saved : {};
  const axes = isPlainObject(source.axes) ? source.axes : {};
  const axisTitle = (side) => stringOr(isPlainObject(axes[side]) ? axes[side].title : '', '');
  const axisIsVisible = (side) => !isPlainObject(axes[side]) || axes[side].visible !== false;
  const series = (Array.isArray(source.series) ? source.series : [])
    .filter((s) => typeof s?.name === 'string')
    .map((s, position) => ({
      name: s.name,
      type: oneOf(s.type, SERIES_TYPES, 'bar'),
      color: toHexColor(s.color) || paletteColor(palette, position),
      unit: stringOr(s.unit, ''),
      decimals: Number.isInteger(s.decimals) && s.decimals >= 0 && s.decimals <= MAXIMUM_DECIMALS ? s.decimals : null,
      showValues: s.showValues === true,
      labelPosition: oneOf(s.labelPosition, Object.values(LABEL_POSITIONS), null),
      values: (Array.isArray(s.values) ? s.values : []).map((value) => (Number.isFinite(value) ? value : null)),
    }));

  return {
    version: SAVED_VALUE_VERSION,
    title: stringOr(source.title, ''),
    description: stringOr(source.description, ''),
    source: stringOr(source.source, ''),
    labelColumn: stringOr(source.labelColumn, ''),
    labels: (Array.isArray(source.labels) ? source.labels : []).map((label) => (label === null || label === undefined ? '' : String(label))),
    series,
    stacked: source.stacked === true,
    axes: {
      left: { title: axisTitle('left'), visible: axisIsVisible('left') },
      right: { title: axisTitle('right'), visible: axisIsVisible('right') },
    },
  };
}

export function readChartValue(savedValue, { palette = DEFAULT_PALETTE } = {}) {
  const emptyChart = () => normalizeChartValue({}, palette);
  if (savedValue === null || savedValue === undefined || savedValue === '') return { chart: emptyChart(), notices: [] };

  const parsed = typeof savedValue === 'string' ? tryParseJson(savedValue) : savedValue;
  const isChart = isPlainObject(parsed) && typeof parsed.version === 'number' && parsed.version >= SAVED_VALUE_VERSION;
  if (!isChart) return { chart: emptyChart(), notices: [UNREADABLE_NOTICE] };
  return { chart: normalizeChartValue(parsed, palette), notices: parsed.version > SAVED_VALUE_VERSION ? [NEWER_VERSION_NOTICE] : [] };
}
