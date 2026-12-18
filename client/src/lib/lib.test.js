import { formatPaise } from './money';
import { safeReturnPath } from './returnPath';
import { clockSkewMs, formatDuration, msUntil } from './time';
import { allPaymentsConfirmed, cancelExplanation } from './cartStatus';

describe('formatPaise', () => {
  it('formats whole rupees and paise from integers', () => {
    expect(formatPaise(3450)).toBe('₹34.50');
    expect(formatPaise(129)).toBe('₹1.29');
    expect(formatPaise(19900)).toBe('₹199');
    expect(formatPaise(0)).toBe('₹0');
    expect(formatPaise(12345600)).toBe('₹1,23,456');
  });
  it('handles missing values', () => {
    expect(formatPaise(undefined)).toBe('—');
  });
});

describe('safeReturnPath', () => {
  it('keeps local paths such as invite links', () => {
    expect(safeReturnPath('/join/demoA12345')).toBe('/join/demoA12345');
    expect(safeReturnPath('/carts/cart1?x=1')).toBe('/carts/cart1?x=1');
  });
  it('rejects external, protocol-relative and odd paths', () => {
    expect(safeReturnPath('https://evil.test')).toBe('/');
    expect(safeReturnPath('//evil.test')).toBe('/');
    expect(safeReturnPath('/\\evil.test')).toBe('/');
    expect(safeReturnPath('/login?next=/x')).toBe('/');
    expect(safeReturnPath(null)).toBe('/');
  });
});

describe('server-clock countdown', () => {
  it('corrects for browser clock skew using serverNow', () => {
    const browserNow = Date.parse('2026-12-19T12:00:00Z');
    // Browser clock is 2 minutes behind the server.
    const skew = clockSkewMs('2026-12-19T12:02:00Z', browserNow);
    expect(skew).toBe(120000);
    expect(msUntil('2026-12-19T12:15:00Z', skew, browserNow)).toBe(13 * 60000);
    expect(msUntil('2026-12-19T11:00:00Z', skew, browserNow)).toBe(0);
  });
  it('formats durations', () => {
    expect(formatDuration(65000)).toBe('1:05');
    expect(formatDuration(3725000)).toBe('1:02:05');
  });
});

describe('cancelExplanation', () => {
  it('uses the server cancelReason when present', () => {
    expect(cancelExplanation({ cancelReason: 'host', paymentDeadline: 'x' })).toBe('The host cancelled this cart. Nobody was charged.');
    expect(cancelExplanation({ cancelReason: 'empty', paymentDeadline: null })).toMatch(/no items/);
    expect(cancelExplanation({ cancelReason: 'unpaid', paymentDeadline: 'x' })).toMatch(/payment window closed before everyone confirmed/);
  });
  it('explains a cancellation before checkout', () => {
    expect(cancelExplanation({ paymentDeadline: null })).toMatch(/before checkout/);
  });
  it('explains a cancellation during checkout without blaming anyone', () => {
    expect(cancelExplanation({ paymentDeadline: 'x', confirmedCount: 0, activeCount: 2 })).toMatch(/nobody was charged/);
  });
});

describe('allPaymentsConfirmed', () => {
  it('requires a locked quote with at least one paying member and exact counts', () => {
    expect(allPaymentsConfirmed({ status: 'locked', activeCount: 2, confirmedCount: 2, canOrder: false })).toBe(true);
    for (const [status, activeCount, confirmedCount] of [
      ['locked', 2, 1], ['locked', 0, 0], ['locked', 1, 2], ['open', 1, 1],
      ['ordered', 1, 1], ['ready', 1, 1], ['cancelled', 1, 1],
    ]) expect(allPaymentsConfirmed({ status, activeCount, confirmedCount })).toBe(false);
  });
});
