// In-browser mock of the v1.1 API, used only when USE_MOCKS is on.
// It follows the contract in CartPool-Master-Plan.md section 5 closely enough
// to demo the full flow (board → join → items → lock → confirm → order →
// pickup) and to drive UI tests. It is not a substitute for the real server.
import { AxiosError } from 'axios';
import { billsFor } from './pricing';
import { hostels, products, seedState } from './seed';

const STORAGE_KEY = 'cartpool.mockdb';
const PAYMENT_WINDOW_MS = 15 * 60000;
const MAX_PARTICIPANTS = 20;
const persist = import.meta.env.MODE !== 'test';

let clockOffsetMs = 0;
const now = () => Date.now() + clockOffsetMs;
let state = load();

function load() {
  if (persist) {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved?.users) return saved;
    } catch {
      /* fall through to seed */
    }
  }
  return seedState(now());
}
function save() {
  if (persist) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Test helpers
export function resetMockState() {
  clockOffsetMs = 0;
  state = seedState(now());
  save();
}
export function advanceMockClock(ms) {
  clockOffsetMs += ms;
}
export function mockState() {
  return state;
}

class HttpError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
const fail = (status, code, message, details) => {
  throw new HttpError(status, code, message || code, details);
};

const iso = (ms) => new Date(ms).toISOString();
const userById = (id) => state.users.find((u) => u.id === id);
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, hostel: hostels[u.hostelId] });
const tokenFor = (u) => `mock-token.${u.id}`;
const lineTotal = (p) => p.items.reduce((s, i) => s + i.qty * i.pricePaise, 0);

function authUser(config) {
  const header = config.headers?.Authorization || config.headers?.authorization || '';
  const match = /^Bearer mock-token\.(.+)$/.exec(header);
  const user = match && userById(match[1]);
  if (!user) fail(401, 'AUTH_REQUIRED', 'Please log in.');
  return user;
}

// Lazily apply elapsed deadlines in order, like the real server will.
function settle(cart) {
  const t = now();
  if (cart.status === 'open' && t >= Date.parse(cart.deadline)) {
    const { activeIds } = billsFor(cart.participants);
    if (activeIds.length === 0) {
      cart.status = 'cancelled';
      cart.cancelReason = 'empty';
    } else {
      freeze(cart, Date.parse(cart.deadline));
    }
    cart.version += 1;
  }
  if (cart.status === 'locked' && t >= Date.parse(cart.paymentDeadline)) {
    const allConfirmed = cart.frozen.activeIds.every((id) => participant(cart, id).confirmed);
    if (!allConfirmed) {
      cart.status = 'cancelled';
      cart.cancelReason = 'unpaid';
      cart.participants.forEach((p) => (p.confirmed = false));
      cart.version += 1;
    }
  }
}

function freeze(cart, lockedAt) {
  cart.frozen = billsFor(cart.participants);
  cart.status = 'locked';
  cart.quoteId = `q${++state.seq}`;
  cart.paymentDeadline = iso(lockedAt + PAYMENT_WINDOW_MS);
}

const participant = (cart, userId) => cart.participants.find((p) => p.userId === userId);

function summary(cart, user) {
  const live = cart.frozen || billsFor(cart.participants);
  return {
    id: cart.id,
    title: cart.title,
    pickup: cart.pickup,
    hostName: userById(cart.hostId).name,
    isHost: cart.hostId === user.id,
    status: cart.status,
    deadline: cart.deadline,
    paymentDeadline: cart.paymentDeadline,
    participantCount: cart.participants.length,
    activeCount: live.activeIds.length,
    confirmedCount: live.activeIds.filter((id) => participant(cart, id)?.confirmed).length,
    remainingPaise: Math.max(0, 19900 - live.subtotalPaise),
    inviteCode: cart.inviteCode,
    version: cart.version,
    serverNow: iso(now()),
    ...(cart.status === 'cancelled' && cart.cancelReason ? { cancelReason: cart.cancelReason } : {}),
  };
}

function cartView(cart, user) {
  const me = participant(cart, user.id);
  const live = cart.frozen || billsFor(cart.participants);
  const activeIds = live.activeIds;
  const confirmedCount = activeIds.filter((id) => participant(cart, id)?.confirmed).length;
  const view = {
    ...summary(cart, user),
    quoteId: cart.quoteId,
    confirmedCount,
    canOrder: cart.status === 'locked' && activeIds.length > 0 && confirmedCount === activeIds.length,
    subtotalPaise: live.subtotalPaise,
    feesPaise: live.feesPaise,
    myItems: me.items.map((i) => ({ ...i })),
    myBill: { ...(live.bills[user.id] || { itemsPaise: 0, feePaise: 0, duePaise: 0, soloPaise: 0, savedPaise: 0 }), confirmed: me.confirmed },
  };
  if (cart.hostId === user.id) {
    const list = new Map();
    for (const p of cart.participants) {
      for (const i of p.items) {
        const row = list.get(i.productId) || { productId: i.productId, name: i.name, qty: 0 };
        row.qty += i.qty;
        list.set(i.productId, row);
      }
    }
    view.shoppingList = [...list.values()];
    view.payments = activeIds.map((id) => ({
      userId: id,
      name: userById(id).name,
      duePaise: live.bills[id].duePaise,
      confirmed: participant(cart, id).confirmed,
    }));
  }
  return view;
}

function findCart(id, user) {
  const cart = state.carts.find((c) => c.id === id);
  if (!cart) fail(404, 'CART_NOT_FOUND', 'Cart not found.');
  if (cart.hostelId !== user.hostelId) fail(403, 'NOT_SAME_HOSTEL', 'Different hostel.');
  settle(cart);
  return cart;
}
function memberCart(id, user) {
  const cart = findCart(id, user);
  if (!participant(cart, user.id)) fail(403, 'NOT_PARTICIPANT', 'Not a participant.');
  return cart;
}
function inviteCart(code, user) {
  const cart = state.carts.find((c) => c.inviteCode === code);
  if (!cart) fail(404, 'INVITE_NOT_FOUND', 'Invite not found.');
  if (cart.hostelId !== user.hostelId) fail(403, 'NOT_SAME_HOSTEL', 'Different hostel.');
  settle(cart);
  return cart;
}
function requireVersion(cart, body) {
  if (!Number.isInteger(body?.version)) fail(400, 'VALIDATION_ERROR', 'version is required', [{ path: 'version', message: 'Required' }]);
  if (body.version !== cart.version) fail(409, 'STALE_VERSION', 'Cart changed.');
}
function requireHost(cart, user) {
  if (cart.hostId !== user.id) fail(403, 'HOST_ONLY', 'Host only.');
}

const routes = [
  ['GET', /^\/health$/, () => ({ status: 'ok', mock: true })],

  ['POST', /^\/auth\/register$/, (_c, body) => {
    const details = [];
    if (!body?.name?.trim()) details.push({ path: 'name', message: 'Enter your name' });
    if (!/^\S+@\S+\.\S+$/.test(body?.email || '')) details.push({ path: 'email', message: 'Enter a valid email' });
    if ((body?.password || '').length < 8) details.push({ path: 'password', message: 'Use at least 8 characters' });
    const hostel = Object.values(hostels).find((h) => h.code === String(body?.hostelCode || '').toUpperCase());
    if (!hostel) details.push({ path: 'hostelCode', message: 'Use demo hostel code A or B' });
    if (details.length) fail(400, 'VALIDATION_ERROR', 'Invalid input', details);
    const email = body.email.trim().toLowerCase();
    if (state.users.some((u) => u.email === email)) fail(409, 'EMAIL_TAKEN', 'Email taken.');
    const user = { id: `user-${++state.seq}`, name: body.name.trim(), email, password: body.password, hostelId: hostel.id };
    state.users.push(user);
    return { token: tokenFor(user), user: publicUser(user) };
  }, 201],

  ['POST', /^\/auth\/login$/, (_c, body) => {
    const user = state.users.find((u) => u.email === String(body?.email || '').trim().toLowerCase());
    if (!user || user.password !== body?.password) fail(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    return { token: tokenFor(user), user: publicUser(user) };
  }],

  ['GET', /^\/auth\/me$/, (c) => publicUser(authUser(c))],

  ['GET', /^\/products$/, (c) => (authUser(c), products)],

  ['GET', /^\/carts$/, (c) => {
    const user = authUser(c);
    const scope = c.params?.scope;
    state.carts.forEach(settle);
    const carts = state.carts.filter((cart) => cart.hostelId === user.hostelId);
    const list = scope === 'mine'
      ? carts.filter((cart) => participant(cart, user.id))
      : carts.filter((cart) => cart.status === 'open');
    return list.sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline)).map((cart) => summary(cart, user));
  }],

  ['POST', /^\/carts$/, (c, body) => {
    const user = authUser(c);
    const details = [];
    const title = String(body?.title || '').trim();
    const pickup = String(body?.pickup || '').trim();
    const minutes = body?.durationMinutes;
    if (title.length < 3 || title.length > 60) details.push({ path: ['title'], message: 'Use 3–60 characters' });
    if (pickup.length < 1 || pickup.length > 60) details.push({ path: ['pickup'], message: 'Use 1–60 characters' });
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 60) details.push({ path: 'durationMinutes', message: 'Choose 5–60 minutes' });
    if (details.length) fail(400, 'VALIDATION_ERROR', 'Invalid input', details);
    const id = `cart${++state.seq}`;
    const cart = {
      id, title, pickup, hostId: user.id, hostelId: user.hostelId,
      inviteCode: `${hostels[user.hostelId].code.toLowerCase()}${Math.random().toString(36).slice(2, 10)}`,
      status: 'open', version: 1, createdAt: iso(now()),
      deadline: iso(now() + minutes * 60000), paymentDeadline: null, quoteId: null, frozen: null,
      participants: [{ userId: user.id, items: [], confirmed: false }],
    };
    state.carts.push(cart);
    return cartView(cart, user);
  }, 201],

  ['GET', /^\/carts\/invite\/([^/]+)$/, (c, _b, [code]) => {
    const user = authUser(c);
    return summary(inviteCart(code, user), user);
  }],

  ['POST', /^\/carts\/invite\/([^/]+)\/join$/, (c, _b, [code]) => {
    const user = authUser(c);
    const cart = inviteCart(code, user);
    if (!participant(cart, user.id)) {
      if (cart.status !== 'open') fail(409, cart.status === 'locked' ? 'CART_LOCKED' : 'INVALID_STATE', 'Not open.');
      if (cart.participants.length >= MAX_PARTICIPANTS) fail(409, 'CART_FULL', 'Cart full.');
      cart.participants.push({ userId: user.id, items: [], confirmed: false });
      cart.version += 1;
    }
    return cartView(cart, user);
  }],

  ['GET', /^\/carts\/([^/]+)$/, (c, _b, [id]) => {
    const user = authUser(c);
    return cartView(memberCart(id, user), user);
  }],

  ['PUT', /^\/carts\/([^/]+)\/items\/([^/]+)$/, (c, body, [id, productId]) => {
    const user = authUser(c);
    const cart = memberCart(id, user);
    const qty = body?.qty;
    if (!Number.isInteger(qty) || qty < 0 || qty > 10) fail(400, 'VALIDATION_ERROR', 'Invalid qty', [{ path: 'qty', message: 'Use a whole number from 0 to 10' }]);
    const product = products.find((p) => p.id === productId);
    if (!product) fail(404, 'PRODUCT_NOT_FOUND', 'No such product.');
    if (cart.status !== 'open') fail(409, 'CART_LOCKED', 'Locked.');
    const me = participant(cart, user.id);
    const line = me.items.find((i) => i.productId === productId);
    if (qty === 0) me.items = me.items.filter((i) => i.productId !== productId);
    else if (line) line.qty = qty;
    else me.items.push({ productId, name: product.name, qty, pricePaise: product.pricePaise });
    cart.version += 1;
    return cartView(cart, user);
  }],

  // Proposed on issue #8: lifetime savings for the caller only, from each frozen quote.
  ['GET', /^\/me\/savings$/, (c) => {
    const user = authUser(c);
    const done = state.carts
      .filter((cart) => cart.status === 'ready' && cart.frozen?.bills[user.id]?.itemsPaise > 0)
      .map((cart) => {
        const b = cart.frozen.bills[user.id];
        return { cartId: cart.id, title: cart.title, completedAt: cart.readyAt || cart.createdAt,
          itemsPaise: b.itemsPaise, feePaise: b.feePaise, savedPaise: b.savedPaise, soloFeesPaise: b.soloPaise - b.itemsPaise };
      })
      .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
    const sum = (k) => done.reduce((t, r) => t + r[k], 0);
    return {
      totalSavedPaise: sum('savedPaise'),
      completedOrders: done.length,
      sharedFeesPaise: sum('feePaise'),
      soloFeesPaise: sum('soloFeesPaise'),
      itemsPaise: sum('itemsPaise'),
      recent: done.slice(0, 10).map((r) => ({ cartId: r.cartId, title: r.title, completedAt: r.completedAt, itemsPaise: r.itemsPaise, feePaise: r.feePaise, savedPaise: r.savedPaise })),
    };
  }],

  ['POST', /^\/carts\/([^/]+)\/(leave|lock|confirm|order|ready|cancel)$/, (c, body, [id, action]) => {
    const user = authUser(c);
    const cart = memberCart(id, user);
    const me = participant(cart, user.id);
    // The real API binds confirmations to a frozen quote, independently of version.
    if (action === 'confirm') {
      if (typeof body?.quoteId !== 'string' || !body.quoteId || (body.version !== undefined && (!Number.isInteger(body.version) || body.version < 0))) {
        fail(400, 'VALIDATION_ERROR', 'Invalid quote.');
      }
      if (cart.cancelReason === 'unpaid') fail(409, 'PAYMENT_EXPIRED', 'Payment expired.');
      if (body.quoteId !== cart.quoteId) fail(409, 'QUOTE_MISMATCH', 'Quote changed.');
      if (me.confirmed) return cartView(cart, user);
    } else {
      requireVersion(cart, body);
    }
    switch (action) {
      case 'leave':
        if (cart.hostId === user.id) fail(409, 'HOST_CANNOT_LEAVE', 'Host cannot leave.');
        if (cart.status !== 'open') fail(409, 'INVALID_STATE', 'Not open.');
        cart.participants = cart.participants.filter((p) => p.userId !== user.id);
        cart.version += 1;
        return { id: cart.id };
      case 'lock':
        requireHost(cart, user);
        if (cart.status !== 'open') fail(409, 'INVALID_STATE', 'Not open.');
        if (cart.participants.every((p) => lineTotal(p) === 0)) fail(409, 'CART_EMPTY', 'Empty.');
        freeze(cart, now());
        break;
      case 'confirm':
        if (cart.status !== 'locked') fail(409, 'INVALID_STATE', 'Not locked.');
        if (body.quoteId !== cart.quoteId) fail(409, 'QUOTE_MISMATCH', 'Quote changed.');
        if (!cart.frozen.activeIds.includes(user.id)) fail(409, 'INVALID_STATE', 'Nothing to pay.');
        me.confirmed = true;
        break;
      case 'order': {
        requireHost(cart, user);
        if (cart.status !== 'locked') fail(409, 'INVALID_STATE', 'Not locked.');
        const unpaid = cart.frozen.activeIds.filter((uid) => !participant(cart, uid).confirmed);
        if (unpaid.length) fail(409, 'UNSETTLED_PARTICIPANTS', 'Unpaid.');
        cart.status = 'ordered';
        break;
      }
      case 'ready':
        requireHost(cart, user);
        if (cart.status !== 'ordered') fail(409, 'INVALID_STATE', 'Not ordered.');
        cart.status = 'ready';
        cart.readyAt = iso(now());
        break;
      case 'cancel':
        requireHost(cart, user);
        if (!['open', 'locked'].includes(cart.status)) fail(409, 'INVALID_STATE', 'Too late.');
        cart.status = 'cancelled';
        cart.cancelReason = 'host';
        cart.participants.forEach((p) => (p.confirmed = false));
        break;
      default:
        fail(404, 'NOT_FOUND', 'Unknown action');
    }
    cart.version += 1;
    return cartView(cart, user);
  }],
];

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export async function mockAdapter(config) {
  if (persist) await delay(120 + Math.random() * 180);
  const method = config.method.toUpperCase();
  const url = config.url.replace(/^\/api/, '').split('?')[0];
  let body;
  try {
    body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
  } catch {
    body = undefined;
  }
  const respond = (status, payload) => ({ data: payload, status, statusText: String(status), headers: {}, config, request: {} });

  for (const [m, pattern, handler, okStatus = 200] of routes) {
    if (m !== method) continue;
    const match = pattern.exec(url);
    if (!match) continue;
    try {
      const result = handler(config, body, match.slice(1).map(decodeURIComponent));
      save();
      return respond(okStatus, { data: result });
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      const error = e instanceof HttpError
        ? { code: e.code, message: e.message, details: e.details }
        : { code: 'INTERNAL_ERROR', message: 'Mock failure', details: [] };
      const response = respond(status, { error });
      throw new AxiosError(error.message, status >= 500 ? 'ERR_BAD_RESPONSE' : 'ERR_BAD_REQUEST', config, {}, response);
    }
  }
  const response = respond(404, { error: { code: 'NOT_FOUND', message: `No mock for ${method} ${url}`, details: [] } });
  throw new AxiosError('Not found', 'ERR_BAD_REQUEST', config, {}, response);
}
