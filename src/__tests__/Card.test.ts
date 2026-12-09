import {AMEX, AMEX_3DS, AMEX_3DS_DECLINED, AMEX_DECLINED, VISA, makeCard} from './testCards';

describe('Card validation', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-09T12:00:00Z'));
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  describe('American Express', () => {
    it('accepts a 15-digit Amex number', () => {
      expect(makeCard(AMEX, 12, 30, '1234').isValidCardNumber()).toBe(true);
    });

    it('accepts a 4-digit CVV', () => {
      const card = makeCard(AMEX, 12, 30, '1234');
      expect(card.isValidCvv()).toBe(true);
      expect(card.isValidCard()).toBe(true);
    });

    it('rejects a 3-digit CVV', () => {
      const card = makeCard(AMEX, 12, 30, '123');
      expect(card.isValidCvv()).toBe(false);
      expect(card.isValidCard()).toBe(false);
    });
  });

  it.each([AMEX_3DS, AMEX_DECLINED, AMEX_3DS_DECLINED])('accepts Amex test card %s with a 4-digit CVV', (number) => {
    expect(makeCard(number, 12, 30, '1234').isValidCard()).toBe(true);
  });

  describe('Visa', () => {
    it('accepts a 3-digit CVV', () => {
      expect(makeCard(VISA, 12, 30, '123').isValidCard()).toBe(true);
    });

    it('rejects a 4-digit CVV', () => {
      expect(makeCard(VISA, 12, 30, '1234').isValidCvv()).toBe(false);
    });
  });

  it('rejects a number that fails the Luhn check', () => {
    expect(makeCard('374455551111664', 12, 30, '1234').isValidCardNumber()).toBe(false);
  });

  it('rejects numbers that are too short or too long', () => {
    expect(makeCard('42424242424', 12, 30, '123').isValidCardNumber()).toBe(false);
    expect(makeCard('42424242424242424242', 12, 30, '123').isValidCardNumber()).toBe(false);
  });

  describe('expiry', () => {
    it('accepts the current month', () => {
      expect(makeCard(VISA, 12, 26, '123').isValidExpireDate()).toBe(true);
    });

    it('rejects a past month in the current year', () => {
      expect(makeCard(VISA, 11, 26, '123').isValidExpireDate()).toBe(false);
    });

    it('rejects a past year', () => {
      expect(makeCard(VISA, 12, 25, '123').isValidExpireYear()).toBe(false);
    });

    it('rejects an invalid month', () => {
      expect(makeCard(VISA, 13, 30, '123').isValidExpireMonth()).toBe(false);
      expect(makeCard(VISA, 0, 30, '123').isValidExpireMonth()).toBe(false);
    });
  });
});
