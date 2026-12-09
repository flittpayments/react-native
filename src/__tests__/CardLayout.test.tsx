import React from 'react';
import {TextInput} from 'react-native';
import renderer, {act, ReactTestRenderer} from 'react-test-renderer';

import {CardInput} from '../CardInput';
import {AMEX, makeCard} from './testCards';

function render() {
  const ref = React.createRef<CardInput>();
  let tree!: ReactTestRenderer;
  act(() => {
    tree = renderer.create(<CardInput ref={ref} />);
  });
  const inputs = () => tree.root.findAllByType(TextInput);
  return {ref, inputs};
}

describe('CardLayout', () => {
  it('showCard() puts each value in its own field', () => {
    const {ref, inputs} = render();
    act(() => ref.current!.showCard(makeCard(AMEX, 3, 31, '')));

    const [number, mm, yy, cvv] = inputs();
    expect(number.props.value).toBe(AMEX);
    expect(mm.props.value).toBe('03');
    expect(yy.props.value).toBe('31');
    expect(cvv.props.value).toBe('');
    expect(cvv.props.maxLength).toBe(4);
    expect(number.props.editable).toBe(true);
  });

  it('getCard() returns null while a card is shown', () => {
    const {ref} = render();
    act(() => ref.current!.showCard(makeCard(AMEX, 3, 31, '')));
    expect(ref.current!.getCard()).toBeNull();
  });

  it('test() fills in a valid, unexpired test card', () => {
    const {ref} = render();
    act(() => ref.current!.test());
    const card = ref.current!.getCard()!;
    expect(card.isValidCard()).toBe(true);
  });
});
