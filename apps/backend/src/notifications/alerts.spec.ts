import { alertText, pushSubscriptionSchema } from '@nodedr-restaurant/types';
import { onLan } from '../common/cors-origin';
import { mayHear } from './alerts.service';

const since = '2026-01-01T10:00:00.000Z';
const after = (seconds: number) => Date.parse(since) + seconds * 1000;
const waiter = (id: string) => ({
  id,
  permissions: ['orders.create', 'orders.edit', 'tables.manage'] as never,
});
const chef = { id: 'chef', permissions: ['kds.manage'] as never };

describe('who a staff alert rings for', () => {
  const call = { kind: 'call' as const, table: '4', waiterId: 'ravi', since };

  it("rings only the table's own waiter at first, then the whole floor", () => {
    expect(mayHear(call, waiter('ravi'), after(5))).toBe(true);
    expect(mayHear(call, waiter('asha'), after(5))).toBe(false);
    expect(mayHear(call, waiter('asha'), after(46))).toBe(true);
    expect(mayHear(call, waiter('ravi'), after(46))).toBe(true);
    expect(mayHear(call, chef, after(46))).toBe(false);
  });

  it('rings the whole floor when no waiter is assigned', () => {
    const ready = { kind: 'ready' as const, table: '4', waiterId: null, since };
    expect(mayHear(ready, waiter('asha'), after(1))).toBe(true);
    expect(mayHear(ready, chef, after(1))).toBe(false);
  });

  it('rings a new order in the kitchen, not for waiters', () => {
    const order = { ...call, kind: 'order' as const };
    expect(mayHear(order, chef, after(1))).toBe(true);
    expect(mayHear(order, waiter('ravi'), after(1))).toBe(false);
  });
});

describe('what an alert says', () => {
  const ready = { kind: 'ready' as const, ask: null, order: '12' };
  it('names the table, or the order when there is none', () => {
    expect(alertText({ ...ready, table: '4' })).toBe(
      "Table 4's order is ready",
    );
    expect(alertText({ ...ready, table: 'Terrace 2' })).toBe(
      "Terrace 2's order is ready",
    );
    expect(alertText({ ...ready, table: null })).toBe('Order 12 is ready');
    expect(alertText({ ...ready, table: '4' }, 'hi')).toBe(
      'टेबल 4 का ऑर्डर तैयार है',
    );
  });
});

describe('addresses the server will trust', () => {
  const keys = { p256dh: 'a', auth: 'b' };
  const ok = (endpoint: string) =>
    pushSubscriptionSchema.safeParse({ endpoint, keys }).success;
  it('posts push messages to browser makers only', () => {
    expect(ok('https://fcm.googleapis.com/fcm/send/abc')).toBe(true);
    expect(ok('https://web.push.apple.com/abc')).toBe(true);
    expect(ok('https://fcm.googleapis.com.evil.test/abc')).toBe(false);
    expect(ok('https://evilpush.apple.com/abc')).toBe(false);
    expect(ok('http://localhost:4100/')).toBe(false);
  });
  it('lets phones on the same Wi-Fi in on the same port only', () => {
    const site = 'http://localhost:1995';
    expect(onLan('http://192.168.1.8:1995', site)).toBe(true);
    expect(onLan('http://192.168.1.8:3000', site)).toBe(false);
    expect(onLan('http://192.168.1.8.evil.test:1995', site)).toBe(false);
  });
});
