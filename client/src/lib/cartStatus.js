export const STATUS_LABEL = {
  open: 'Open',
  locked: 'Awaiting payments',
  ordered: 'Order placed',
  ready: 'Ready for pickup',
  cancelled: 'Cancelled',
};

// canOrder is host-only. The counts describe the same frozen quote for every member.
export function allPaymentsConfirmed(cart) {
  return cart.status === 'locked' && cart.activeCount > 0 && cart.confirmedCount === cart.activeCount;
}

export const FINAL_STATUSES = new Set(['ready', 'cancelled']);

export const CANCEL_SHORT = {
  host: 'Cancelled by host',
  empty: 'Closed with no items',
  unpaid: 'Not everyone paid in time',
};

// Uses the optional cancelReason (host | empty | unpaid, feature/api 3aeab81).
// Older carts without it get neutral wording that does not guess who cancelled.
export function cancelExplanation(cart) {
  if (cart.cancelReason === 'unpaid') return 'The payment window closed before everyone confirmed, so the simulated order was cancelled. Nobody was charged.';
  if (cart.cancelReason === 'empty') return 'The cart reached its deadline with no items, so it was closed.';
  if (cart.cancelReason === 'host') return 'The host cancelled this cart. Nobody was charged.';
  if (cart.paymentDeadline && cart.confirmedCount < cart.activeCount) {
    return 'This order was cancelled during checkout, either by the host or because the payment window closed before everyone confirmed. Simulated confirmations were voided and nobody was charged.';
  }
  if (!cart.paymentDeadline) return 'This cart was cancelled before checkout. Nobody was charged.';
  return 'This order was cancelled. Nobody was charged.';
}
