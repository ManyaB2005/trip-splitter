const RUPEE_INPUT_REGEX = /^-?\d+(\.\d{1,2})?$/;

/**
 * Converts a rupee string (e.g. "1250.50") to integer paise (125050) without float math.
 * Returns null if invalid or has more than 2 decimal places.
 */
export function parseRupeesToPaise(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !RUPEE_INPUT_REGEX.test(trimmed)) {
    return null;
  }

  const isNegative = trimmed.startsWith('-');
  const unsigned = isNegative ? trimmed.slice(1) : trimmed;
  const [wholePart = '0', decimalPart = ''] = unsigned.split('.');

  const rupees = Number(wholePart);
  const paise = Number(decimalPart.padEnd(2, '0'));

  if (!Number.isSafeInteger(rupees) || !Number.isSafeInteger(paise)) {
    return null;
  }

  const totalPaise = rupees * 100 + paise;
  return isNegative ? -totalPaise : totalPaise;
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats integer paise into Indian format, e.g., 10000000 -> "₹1,00,000.00".
 */
export function formatPaiseToINR(paise: number): string {
  const normalized = Object.is(paise, -0) ? 0 : paise;
  return inrFormatter.format(normalized / 100);
}