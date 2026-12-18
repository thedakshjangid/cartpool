// Turns any Axios failure into one predictable shape for the UI:
// { status, code, message, details }. The server contract is
// {"error":{"code","message","details"}}; network failures get NETWORK_ERROR.
export class ApiError extends Error {
  constructor({ status = 0, code = 'NETWORK_ERROR', message, details = [] }) {
    super(message || friendlyMessage(code));
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = Array.isArray(details) ? details : [];
  }
}

const MESSAGES = {
  NETWORK_ERROR: 'We could not reach CartPool. Check your connection and try again.',
  VALIDATION_ERROR: 'Please check the highlighted fields.',
  INVALID_CREDENTIALS: 'That email and password do not match.',
  AUTH_REQUIRED: 'Please log in to continue.',
  TOKEN_EXPIRED: 'Your session expired. Please log in again.',
  NOT_SAME_HOSTEL: 'This cart belongs to another hostel.',
  NOT_PARTICIPANT: 'You are not part of this cart.',
  HOST_ONLY: 'Only the host can do that.',
  CART_NOT_FOUND: 'We could not find that cart.',
  PRODUCT_NOT_FOUND: 'That product is no longer in the catalogue.',
  INVITE_NOT_FOUND: 'That invite link is not valid.',
  EMAIL_TAKEN: 'An account with that email already exists.',
  CART_FULL: 'This cart is full.',
  CART_LOCKED: 'This cart is locked, so items can no longer change.',
  CART_EMPTY: 'Add at least one item before locking the cart.',
  INVALID_STATE: 'That action is not available in the cart’s current state.',
  HOST_CANNOT_LEAVE: 'The host cannot leave. Cancel the cart instead.',
  STALE_VERSION: 'The cart changed while you were looking. We refreshed it, so please review and try again.',
  QUOTE_MISMATCH: 'Your bill changed. Review the new amount before confirming.',
  PAYMENT_EXPIRED: 'The payment window has closed.',
  UNSETTLED_PARTICIPANTS: 'Everyone must confirm their share before the order can be placed.',
  RATE_LIMITED: 'Too many attempts. Wait a minute and try again.',
  INTERNAL_ERROR: 'Something went wrong on our side. Check the cart and try again.',
};

export function friendlyMessage(code) {
  return MESSAGES[code] || 'Something went wrong. Please try again.';
}

// Errors that mean "reload the bill and show what is outstanding".
export const REFRESH_CODES = new Set([
  'STALE_VERSION', 'QUOTE_MISMATCH', 'PAYMENT_EXPIRED', 'UNSETTLED_PARTICIPANTS',
  'CART_LOCKED', 'INVALID_STATE', 'CART_EMPTY', 'CART_FULL',
]);

export function toApiError(error) {
  if (error instanceof ApiError) return error;
  const response = error?.response;
  if (!response) return new ApiError({ code: 'NETWORK_ERROR' });
  const body = response.data?.error;
  const code = body?.code || (response.status >= 500 ? 'INTERNAL_ERROR' : `HTTP_${response.status}`);
  // Prefer our own wording for known codes; fall back to the server's message.
  const message = MESSAGES[code] || body?.message;
  return new ApiError({ status: response.status, code, message, details: body?.details });
}

// What each form field accepts, in plain words. The API validates with Zod and
// returns its raw wording (e.g. "Too small: expected string to have >=8
// characters"), so the UI shows these messages for any field it recognises.
// Rules mirror server/src/app.js.
export const FIELD_MESSAGES = {
  name: 'Enter your name (up to 60 characters).',
  email: 'Enter a valid email address, like name@example.test.',
  password: 'Use 8 to 72 characters.',
  hostelCode: 'Use demo hostel code A or B.',
  title: 'Use 3 to 60 characters.',
  pickup: 'Enter a pickup point (up to 60 characters).',
  durationMinutes: 'Choose between 5 and 60 minutes.',
  qty: 'Choose a quantity from 0 to 10.',
};

// Map VALIDATION_ERROR details to { field: message }. The server sends them as
// [{ path: ['password'], message }]; older shapes use a string path or field.
export function fieldErrors(error) {
  const out = {};
  for (const d of error?.details || []) {
    const key = Array.isArray(d.path) ? d.path.join('.') : d.path || d.field;
    if (key && !out[key]) out[key] = FIELD_MESSAGES[key] || d.message || friendlyMessage('VALIDATION_ERROR');
  }
  return out;
}
