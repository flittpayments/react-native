import React from 'react';
import renderer, {act, ReactTestRenderer} from 'react-test-renderer';

import {Cloudipsp} from '../Cloudipsp';
import {CloudipspWebView} from '../CloudipspWebview';
import {Order} from '../models';
import {SDK_VERSION} from '../version';
import {AMEX, AMEX_3DS, makeCard} from './testCards';

type Call = {url: string; init: any; body: any};

const ACS_URL = 'https://acs.example.com/3ds';

function mockApi({threeDS = false, responseUrl = 'http://callback'} = {}): Call[] {
  const calls: Call[] = [];
  const respond = (response: any) => Promise.resolve({json: () => Promise.resolve({response})});
  (globalThis as any).fetch = jest.fn((url: string, init: any) => {
    if (url === ACS_URL) {
      calls.push({url, init, body: init.body});
      return Promise.resolve({headers: {get: () => null}, text: () => Promise.resolve('<html>3DS</html>')});
    }
    const body = JSON.parse(init.body).request;
    calls.push({url, init, body});
    if (url.endsWith('/api/checkout/token')) {
      return respond({response_status: 'success', token: 'test-token'});
    }
    if (url.endsWith('/api/checkout/ajax')) {
      if (threeDS) {
        return respond({
          response_status: 'success',
          url: ACS_URL,
          send_data: {MD: 'md', PaReq: 'pareq', TermUrl: 'https://term.example.com'},
        });
      }
      // Non-3DS: the gateway redirects straight to the callback URL.
      return respond({response_status: 'success', url: 'http://callback'});
    }
    if (url.endsWith('/api/checkout/merchant/order')) {
      return respond({
        response_status: 'success',
        response_url: responseUrl,
        order_data: {
          masked_card: '374455XXXXX1663',
          card_bin: 374455,
          amount: '100',
          payment_id: 1,
          currency: 'GEL',
          order_status: 'approved',
          card_type: 'AMEX',
        },
      });
    }
    return Promise.reject(new Error(`unexpected request ${url}`));
  });
  return calls;
}

describe('Cloudipsp.pay with an Amex card', () => {
  const realFetch = (globalThis as any).fetch;
  beforeEach(() => {
    // The SDK logs every request/response in __DEV__.
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterEach(() => {
    (globalThis as any).fetch = realFetch;
    jest.restoreAllMocks();
  });

  it('sends the 4-digit CVV and the 15-digit number to the gateway', async () => {
    const calls = mockApi();
    const cloudipsp = new Cloudipsp(1549901);
    const order = new Order(100, 'GEL', 'order-1', 'Amex test', 'test@example.com');
    const card = makeCard(AMEX, 12, 30, '1234');

    const receipt = await cloudipsp.pay(card, order);

    const checkout = calls.find((c) => c.url.endsWith('/api/checkout/ajax'))!;
    expect(checkout.body).toMatchObject({
      card_number: AMEX,
      cvv2: '1234',
      expiry_date: '1230',
      token: 'test-token',
      payment_system: 'card',
    });
    expect(receipt.status).toBe('approved');
  });

  it('reports the current SDK version in the request headers', async () => {
    const calls = mockApi();
    const cloudipsp = new Cloudipsp(1549901);
    const order = new Order(100, 'GEL', 'order-2', 'Amex test', 'test@example.com');
    await cloudipsp.pay(makeCard(AMEX, 12, 30, '1234'), order);
    expect(calls[0].init.headers['SDK-Version']).toBe(SDK_VERSION);
  });

  it('never logs the full card number or the CVV', async () => {
    mockApi();
    const log = console.log as jest.Mock;
    const cloudipsp = new Cloudipsp(1549901);
    const order = new Order(100, 'GEL', 'order-4', 'Amex test', 'test@example.com');
    await cloudipsp.pay(makeCard(AMEX, 12, 30, '1234'), order);

    const logged = JSON.stringify(log.mock.calls);
    expect(log).toHaveBeenCalled();
    expect(logged).not.toContain(AMEX);
    expect(logged).not.toContain('"cvv2":"1234"');
    expect(logged).toContain('374455*****1663');
  });

  it('refuses an Amex card with a 3-digit CVV before calling the gateway', () => {
    const calls = mockApi();
    const cloudipsp = new Cloudipsp(1549901);
    const order = new Order(100, 'GEL', 'order-3', 'Amex test', 'test@example.com');
    expect(() => cloudipsp.pay(makeCard(AMEX, 12, 30, '123'), order)).toThrow('Card is not valid');
    expect(calls).toHaveLength(0);
  });
});

describe('Cloudipsp 3-D Secure', () => {
  const realFetch = (globalThis as any).fetch;
  let tree: ReactTestRenderer | undefined;

  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterEach(() => {
    act(() => tree?.unmount());
    tree = undefined;
    (globalThis as any).fetch = realFetch;
    jest.restoreAllMocks();
  });

  // The documented integration: show the web view with a state update and pass ref.current.
  // With React 18 batching the ref is still empty at that moment.
  it('waits for the web view when the provider passes an empty ref', async () => {
    mockApi({threeDS: true});
    const webViewRef = React.createRef<CloudipspWebView>();
    const cloudipsp = new Cloudipsp(1549901, (payConfirmator) => {
      setTimeout(() => {
        act(() => {
          tree = renderer.create(React.createElement(CloudipspWebView, {ref: webViewRef}));
        });
      });
      return payConfirmator(webViewRef.current!);
    });
    const order = new Order(100, 'GEL', 'order-3ds', 'Amex 3DS test', 'test@example.com');

    const paying = cloudipsp.pay(makeCard(AMEX_3DS, 12, 30, '1234'), order);

    const webView = await waitFor(() => tree?.root.findAllByType('WebView' as any)[0]);
    expect(webView.props.source.html).toBe('<html>3DS</html>');

    // The ACS redirects back to the callback URL when 3-D Secure is done.
    act(() => webView.props.onLoadStart({nativeEvent: {url: 'http://callback'}}));
    await expect(paying).resolves.toMatchObject({status: 'approved'});
  });

  // Token payments: the order belongs to the merchant, so 3-D Secure ends on the merchant's
  // response_url or on the Flitt redirect page, never on http://callback.
  const MERCHANT_RESPONSE_URL = 'https://shop.example.com/payment-result';
  const FLITT_REDIRECT =
    'http://secure-redirect.cloudipsp.com/submit/#' +
    encodeURIComponent(JSON.stringify({params: {order_status: 'approved', amount: '100', currency: 'GEL', payment_id: 1}}));

  it.each([
    ['the merchant response_url', MERCHANT_RESPONSE_URL + '?order_id=1'],
    ['the Flitt redirect page', FLITT_REDIRECT],
  ])('finishes 3-D Secure for payToken() on %s', async (_name, finalUrl) => {
    mockApi({threeDS: true, responseUrl: MERCHANT_RESPONSE_URL});
    const webViewRef = React.createRef<CloudipspWebView>();
    act(() => {
      tree = renderer.create(React.createElement(CloudipspWebView, {ref: webViewRef}));
    });
    const cloudipsp = new Cloudipsp(1549901, (payConfirmator) => payConfirmator(webViewRef.current!));

    const paying = cloudipsp.payToken(makeCard(AMEX_3DS, 12, 30, '1234'), 'merchant-token');

    const webView = await waitFor(() => {
      const view = tree?.root.findAllByType('WebView' as any)[0];
      return view?.props.source?.html ? view : undefined;
    });
    act(() => webView.props.onLoadStart({nativeEvent: {url: finalUrl}}));
    await expect(paying).resolves.toMatchObject({status: 'approved'});
  });
});

async function waitFor<T>(get: () => T | undefined, timeoutMs = 2000): Promise<T> {
  const started = Date.now();
  for (;;) {
    const value = get();
    if (value) {
      return value;
    }
    if (Date.now() - started > timeoutMs) {
      throw new Error('timed out');
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
