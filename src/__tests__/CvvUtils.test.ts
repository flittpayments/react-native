import {isCvv4Length} from '../CvvUtils';
import {AMEX, AMEX_3DS, AMEX_3DS_DECLINED, AMEX_DECLINED, VISA} from './testCards';

describe('isCvv4Length', () => {
  it.each([AMEX, AMEX_3DS, AMEX_DECLINED, AMEX_3DS_DECLINED, '37', '34', '3744 555511 11663', ' 374455551111663'])(
    'requires a 4-digit CVV for American Express number "%s"',
    (number) => {
      expect(isCvv4Length(number)).toBe(true);
    },
  );

  it.each([VISA, '51', '2221', '6759', '4', '5', '3', ''])(
    'requires a 3-digit CVV for non-Amex number "%s"',
    (number) => {
      expect(isCvv4Length(number)).toBe(false);
    },
  );

  it('handles missing input', () => {
    expect(isCvv4Length(undefined as unknown as string)).toBe(false);
  });
});
