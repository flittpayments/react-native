import React from 'react';
import renderer, {act, ReactTestRenderer} from 'react-test-renderer';

import {CloudipspWebView, resolveCloudipspWebView} from '../CloudipspWebview';

describe('resolveCloudipspWebView', () => {
  let tree: ReactTestRenderer | undefined;

  afterEach(() => {
    act(() => tree?.unmount());
    tree = undefined;
    jest.useRealTimers();
  });

  const mount = () => {
    const ref = React.createRef<CloudipspWebView>();
    act(() => {
      tree = renderer.create(<CloudipspWebView ref={ref} />);
    });
    return ref.current!;
  };

  it('uses the web view it is given', async () => {
    const view = mount();
    await expect(resolveCloudipspWebView(view)).resolves.toBe(view);
  });

  it('falls back to the mounted web view when the ref is still empty', async () => {
    const view = mount();
    await expect(resolveCloudipspWebView(null)).resolves.toBe(view);
  });

  it('waits for the web view to mount', async () => {
    const pending = resolveCloudipspWebView(null);
    const view = mount();
    await expect(pending).resolves.toBe(view);
  });

  it('fails with a clear error when no web view is ever mounted', async () => {
    jest.useFakeTimers();
    const pending = resolveCloudipspWebView(undefined);
    jest.advanceTimersByTime(10000);
    await expect(pending).rejects.toThrow('CloudipspWebView is not mounted');
  });
});
