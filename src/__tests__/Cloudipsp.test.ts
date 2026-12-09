import {Cloudipsp} from '../Cloudipsp';
import {Order} from '../models';
import {SDK_VERSION} from '../version';
import {AMEX, makeCard} from './testCards';

type Call = {url: string; init: any; body: any};

function mockApi(): Call[] {
  const calls: Call[] = [];
  const respond = (response: any) => Promise.resolve({json: () => Promise.resolve({response})});
  (globalThis as any).fetch = jest.fn((url: string, init: any) => {
    const body = JSON.parse(init.body).request;
    calls.push({url, init, body});
    if (url.endsWith('/api/checkout/token')) {
      return respond({response_status: 'success', token: 'test-token'});
    }
    if (url.endsWith('/api/checkout/ajax')) {
      // Non-3DS: the gateway redirects straight to the callback URL.
      return respond({response_status: 'success', url: 'http://callback'});
    }
    if (url.endsWith('/api/checkout/merchant/order')) {
      return respond({
        response_status: 'success',
        response_url: 'http://callback',
        order_data: {
          masked_card: '378282XXXXX0005',
          card_bin: 378282,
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
    expect(logged).toContain('378282*****0005');
  });

  it('refuses an Amex card with a 3-digit CVV before calling the gateway', () => {
    const calls = mockApi();
    const cloudipsp = new Cloudipsp(1549901);
    const order = new Order(100, 'GEL', 'order-3', 'Amex test', 'test@example.com');
    expect(() => cloudipsp.pay(makeCard(AMEX, 12, 30, '123'), order)).toThrow('Card is not valid');
    expect(calls).toHaveLength(0);
  });
});
