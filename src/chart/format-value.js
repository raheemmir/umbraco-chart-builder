import { NUMBER_FORMAT } from '../parsing/number-format.js';
import { CHART_STYLE } from './chart-style.js';

const compactNumber = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const fullNumber = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

const fixedDecimals = (decimals) => new Intl.NumberFormat('en', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

function numberFormatFor({ compact, decimals }) {
  if (compact) return compactNumber;
  return Number.isInteger(decimals) ? fixedDecimals(decimals) : fullNumber;
}

export function formatValue(value, unit = '', { compact = false, decimals = null } = {}) {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  const digits = numberFormatFor({ compact, decimals }).format(Math.abs(value));
  const sign = value < 0 ? '-' : '';
  if (!unit) return `${sign}${digits}`;
  if (unit === NUMBER_FORMAT.percentSign) return `${sign}${digits}${unit}`;
  if (NUMBER_FORMAT.currencySymbols.includes(unit)) return `${sign}${unit}${digits}`;
  return `${sign}${digits} ${unit}`;
}

export function axisTickFormatter(unit) {
  return (value, _index, ticks = [{ value }]) => {
    const compact = ticks.some((tick) => Math.abs(tick.value) >= CHART_STYLE.axes.compactTicksFrom);
    return formatValue(value, unit, { compact });
  };
}
