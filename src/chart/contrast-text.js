const HEX_CHANNELS = Object.freeze([[1, 3], [3, 5], [5, 7]]);
const LUMINANCE_WEIGHTS = Object.freeze([0.2126, 0.7152, 0.0722]);
const SRGB_LINEAR_LIMIT = 0.04045;
const SRGB_LINEAR_SCALE = 12.92;
const SRGB_GAMMA = Object.freeze({ offset: 0.055, scale: 1.055, exponent: 2.4 });
const CONTRAST_FLARE = 0.05;
const FULL_HEX_LENGTH = 7;
const CHANNEL_MAXIMUM = 255;

function linearChannel(channel) {
  const value = channel / CHANNEL_MAXIMUM;
  if (value <= SRGB_LINEAR_LIMIT) return value / SRGB_LINEAR_SCALE;
  return ((value + SRGB_GAMMA.offset) / SRGB_GAMMA.scale) ** SRGB_GAMMA.exponent;
}

export function relativeLuminance(hexColor) {
  if (typeof hexColor !== 'string' || hexColor.length !== FULL_HEX_LENGTH || hexColor[0] !== '#') return null;
  const channels = HEX_CHANNELS.map(([start, end]) => Number.parseInt(hexColor.slice(start, end), 16));
  if (channels.some((channel) => Number.isNaN(channel))) return null;
  return channels.reduce((sum, channel, index) => sum + LUMINANCE_WEIGHTS[index] * linearChannel(channel), 0);
}

const contrastRatio = (first, second) => (Math.max(first, second) + CONTRAST_FLARE) / (Math.min(first, second) + CONTRAST_FLARE);

export function contrastTextColor(backgroundHex, { light, dark }) {
  const background = relativeLuminance(backgroundHex);
  if (background === null) return dark;
  return contrastRatio(background, relativeLuminance(light)) >= contrastRatio(background, relativeLuminance(dark)) ? light : dark;
}
