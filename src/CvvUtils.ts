// Card number prefixes that use a 4-digit security code (American Express: 34, 37).
// Kept in sync with the Flitt Android and Flutter SDKs.
const CVV4_BINS = ["32", "33", "34", "37"];

export function isCvv4Length(cardNumber: string): boolean {
  const digits = (cardNumber || '').replace(/\D/g, '');
  for (let i = CVV4_BINS.length - 1; i >= 0; --i) {
    if (digits.startsWith(CVV4_BINS[i])) {
      return true;
    }
  }
  return false;
}
