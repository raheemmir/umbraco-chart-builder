export const NUMBER_FORMAT = Object.freeze({
  decimalPoint: '.',
  thousandsSeparator: ',',
  digitsPerThousandsGroup: 3,
  percentSign: '%',
  plusSign: '+',
  minusSigns: Object.freeze(['-', '−']),
  openingParenthesis: '(',
  closingParenthesis: ')',
  currencySymbols: Object.freeze(['$', 'C$', 'CA$', 'US$']),
  currencyCodes: Object.freeze(['CAD', 'USD']),
  missingValues: Object.freeze([
    'n/a', 'na', '#n/a', 'nan', 'null', 'none',
    '-', '--', '–', '—', '..', '...', '?',
    '#div/0!', '#value!', '#ref!', '#num!', '#name?', '#null!', '#spill!', '#calc!', '#getting_data',
  ]),
});
