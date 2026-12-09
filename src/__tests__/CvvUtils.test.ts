import {isCvv4Length} from '../CvvUtils';
import {AMEX, AMEX_34, MASTERCARD, VISA} from './testCards';

describe('isCvv4Length', () => {
  it.each([AMEX, AMEX_34, '37', '34', '3782 822463 10005', ' 378282246310005'])(
    'requires a 4-digit CVV for American Express number "%s"',
    (number) => {
      expect(isCvv4Length(number)).toBe(true);
    },
  );

  it.each([VISA, MASTERCARD, '2221000000000009', '6759649826438453', '4', '5', '3', ''])(
    'requires a 3-digit CVV for non-Amex number "%s"',
    (number) => {
      expect(isCvv4Length(number)).toBe(false);
    },
  );

  it('handles missing input', () => {
    expect(isCvv4Length(undefined as unknown as string)).toBe(false);
  });
});
