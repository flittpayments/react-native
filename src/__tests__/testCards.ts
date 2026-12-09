import {Card, CardPrivate} from '../models';

// Flitt test cards.
export const AMEX = '374455551111663'; // American Express, no 3DS, approved
export const AMEX_3DS = '374455556666117'; // American Express, 3DS, approved
export const AMEX_DECLINED = '374411115555663'; // American Express, no 3DS, declined
export const AMEX_3DS_DECLINED = '374411116666550'; // American Express, 3DS, declined
export const VISA = '4444555566661111'; // Visa (also used by CardLayout.test())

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
