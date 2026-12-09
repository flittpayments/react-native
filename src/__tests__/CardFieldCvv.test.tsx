import React from 'react';
import {TextInput} from 'react-native';
import renderer, {act, ReactTestRenderer} from 'react-test-renderer';

import {CardFieldCvv, CardFieldCvvPrivate} from '../CardFieldCvv';

function render() {
  const ref = React.createRef<CardFieldCvv>();
  let tree!: ReactTestRenderer;
  act(() => {
    tree = renderer.create(<CardFieldCvv ref={ref} />);
  });
  const input = () => tree.root.findByType(TextInput);
  const field = () => ref.current as unknown as CardFieldCvvPrivate;
  return {tree, input, field};
}

describe('CardFieldCvv', () => {
  it('limits the CVV to 3 digits by default', () => {
    const {input} = render();
    expect(input().props.maxLength).toBe(3);
    expect(input().props.secureTextEntry).toBe(true);
  });

  // Regression: v1.2.2/1.2.3 rendered maxLength from the static default, so Amex
  // cards could never get a 4-digit CVV.
  it('allows 4 digits once switched to CVV4 mode', () => {
    const {input, field} = render();
    act(() => field()._setCvv4(true));
    expect(input().props.maxLength).toBe(4);
  });

  it('cuts a 4-digit CVV to 3 digits when switching back', () => {
    const {input, field} = render();
    act(() => field()._setCvv4(true));
    act(() => input().props.onChangeText('1234'));
    expect(input().props.value).toBe('1234');

    act(() => field()._setCvv4(false));
    expect(input().props.maxLength).toBe(3);
    expect(input().props.value).toBe('123');
  });

  it('passes merchant props through and calls their onChangeText', () => {
    const onChangeText = jest.fn();
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(<CardFieldCvv placeholder="CVV" testID="cvv" onChangeText={onChangeText} />);
    });
    const input = tree.root.findByType(TextInput);
    expect(input.props.placeholder).toBe('CVV');
    expect(input.props.testID).toBe('cvv');
    act(() => input.props.onChangeText('12'));
    expect(onChangeText).toHaveBeenCalledWith('12');
  });
});
