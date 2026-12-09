import {Card, CardPrivate} from '../models';

// Well-known test PANs (Luhn-valid).
export const AMEX = '378282246310005';
export const AMEX_34 = '341111111111111';
export const VISA = '4111111111111111';
export const MASTERCARD = '5555555555554444';

// Two-digit year that is always in the future relative to "now".
export const futureYy = (): string => String((new Date().getFullYear() + 3) % 100).padStart(2, '0');

// Builds a Card the same way CardLayout.getCard() does.
export function makeCard(number: string, mm: number, yy: number, cvv: string): Card {
  const card = new Card();
  const cardPrivate = card as unknown as CardPrivate;
  cardPrivate.__getCardNumber__ = () => number;
  cardPrivate.__getExpMm__ = () => mm;
  cardPrivate.__getExpYy__ = () => yy;
  cardPrivate.__getCvv__ = () => cvv;
  return card;
}
