/**
 * Money formatting helpers.
 *
 * Values are stored and computed everywhere as signed integer cents. We only
 * convert to a floating-point dollar amount at the very last moment, for
 * display, inside these helpers.
 */

/**
 * Format signed integer cents as a localized currency string.
 *
 * @example formatCents(-8742)  // "-$87.42"
 * @example formatCents(320000) // "$3,200.00"
 */
export function formatCents(amountCents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amountCents / 100);
}

/**
 * Parse a typed dollar amount into signed integer cents, or `null` if it isn't
 * a valid amount. Works on the digits directly to avoid floating-point errors.
 *
 * @example parseCents('-87.42')    // -8742
 * @example parseCents('$3,200')    // 320000
 */
export function parseCents(text: string): number | null {
  const match = text
    .trim()
    .match(/^([+-]?)\$?(\d{1,3}(?:,\d{3})+|\d*)(?:\.(\d{1,2}))?$/);
  if (!match) return null;
  const [, sign, dollars, cents = ''] = match;
  if (!dollars && !cents) return null;
  const total =
    Number(dollars.replaceAll(',', '')) * 100 + Number(cents.padEnd(2, '0'));
  return sign === '-' ? -total : total;
}
