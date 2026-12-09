import React from 'react';
import {TextInput} from 'react-native';
import renderer, {act, ReactTestRenderer} from 'react-test-renderer';

import {CardInput} from '../CardInput';
import {AMEX, VISA, futureYy} from './testCards';

function render() {
  const ref = React.createRef<CardInput>();
  let tree!: ReactTestRenderer;
  act(() => {
    tree = renderer.create(<CardInput ref={ref} />);
  });
  const inputs = () => tree.root.findAllByType(TextInput);
  const number = () => inputs()[0];
  const mm = () => inputs()[1];
  const yy = () => inputs()[2];
  const cvv = () => inputs()[3];
  const type = (input: () => any, text: string) => act(() => input().props.onChangeText(text));
  return {ref, number, mm, yy, cvv, type};
}

describe('CardInput', () => {
  it('starts with a 3-digit CVV limit', () => {
    const {cvv} = render();
    expect(cvv().props.maxLength).toBe(3);
  });

  it('allows a 4-digit CVV after an Amex number is entered', () => {
    const {number, cvv, type} = render();
    type(number, AMEX);
    expect(cvv().props.maxLength).toBe(4);
  });

  it('detects Amex while the number is still being typed', () => {
    const {number, cvv, type} = render();
    type(number, '37');
    expect(cvv().props.maxLength).toBe(4);
  });

  it('detects Amex in a number formatted with spaces', () => {
    const {number, cvv, type} = render();
    type(number, '3744 555511 11663');
    expect(cvv().props.maxLength).toBe(4);
  });

  it('returns a valid Amex card with a 4-digit CVV', () => {
    const {ref, number, mm, yy, cvv, type} = render();
    type(number, AMEX);
    type(mm, '12');
    type(yy, futureYy());
    type(cvv, '1234');

    const card = ref.current!.getCard()!;
    expect(card.isValidCardNumber()).toBe(true);
    expect(card.isValidCvv()).toBe(true);
    expect(card.isValidCard()).toBe(true);
  });

  it('cuts the CVV back to 3 digits when the number changes from Amex to Visa', () => {
    const {ref, number, mm, yy, cvv, type} = render();
    type(number, AMEX);
    type(cvv, '1234');
    type(number, VISA);
    type(mm, '12');
    type(yy, futureYy());

    expect(cvv().props.maxLength).toBe(3);
    expect(cvv().props.value).toBe('123');
    expect(ref.current!.getCard()!.isValidCard()).toBe(true);
  });

  it('keeps the card number limit at 19 digits plus spaces', () => {
    const {number, type} = render();
    expect(number().props.maxLength).toBe(19);
    type(number, '3744 555511 11663');
    expect(number().props.maxLength).toBe(21);
  });
});
