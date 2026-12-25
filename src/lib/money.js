// Money is stored as whole cents (integers) everywhere in the app.
// Decimal dollars are only used when showing an amount or reading what someone typed.

export const MAX_AMOUNT_CENTS = 100_000_000; // $1,000,000.00 per transaction

/**
 * Turn typed text such as "25", "25.5", "$1,250.00" into integer cents.
 * Returns { ok: true, cents } or { ok: false, error }.
 */
export function parseAmountToCents(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    return { ok: false, error: 'Enter an amount.' };
  }
  let text = input.trim();
  if (text.startsWith('$')) text = text.slice(1).trim();

  if (text.startsWith('-') || text.startsWith('−')) {
    return { ok: false, error: 'Enter a positive amount. Choose deposit, withdrawal or transfer to set the direction.' };
  }

  // Allow thousands separators only in the usual groups of three.
  if (text.includes(',')) {
    if (!/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(text)) {
      return { ok: false, error: 'Commas can only separate thousands, as in 1,250.00.' };
    }
    text = text.replace(/,/g, '');
  }

  if (/^\d+\.\d{3,}$/.test(text)) {
    return { ok: false, error: 'Use no more than two decimal places.' };
  }
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(text)) {
    return { ok: false, error: 'Enter a valid amount, such as 25 or 25.50.' };
  }

  const [whole = '', fraction = ''] = text.split('.');
  const dollars = whole === '' ? 0 : Number(whole);
  const centsPart = Number((fraction + '00').slice(0, 2));
  const cents = dollars * 100 + centsPart;

  if (!Number.isSafeInteger(cents)) {
    return { ok: false, error: 'That amount is too large.' };
  }
  if (cents === 0) {
    return { ok: false, error: 'Enter an amount greater than zero.' };
  }
  if (cents > MAX_AMOUNT_CENTS) {
    return { ok: false, error: 'Enter an amount of $1,000,000.00 or less.' };
  }
  return { ok: true, cents };
}

/** Format integer cents as dollars, e.g. 123456 -> "$1,234.56", -500 -> "-$5.00". */
export function formatCents(cents) {
  if (!Number.isInteger(cents)) throw new TypeError('formatCents expects integer cents');
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100).toLocaleString('en-US');
  const rest = String(abs % 100).padStart(2, '0');
  return `${sign}$${dollars}.${rest}`;
}

/** Format with an explicit + or - sign, for transaction lists. */
export function formatSignedCents(cents) {
  if (cents > 0) return `+${formatCents(cents)}`;
  return formatCents(cents);
}

/** Plain decimal for CSV, e.g. -1234 -> "-12.34". No symbols or commas. */
export function centsToDecimalString(cents) {
  if (!Number.isInteger(cents)) throw new TypeError('centsToDecimalString expects integer cents');
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}
