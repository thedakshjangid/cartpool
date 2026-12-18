import { http } from './http';

const data = (res) => res.data.data;
const enc = encodeURIComponent;

export const api = {
  health: () => http.get('/health').then(data),

  register: (body) => http.post('/auth/register', body).then(data),
  login: (body) => http.post('/auth/login', body).then(data),
  me: () => http.get('/auth/me').then(data),

  // Proposed contract on issue #8 (Codex implements the server side).
  savings: () => http.get('/me/savings').then(data),

  products: () => http.get('/products').then(data),

  listCarts: (scope) => http.get('/carts', { params: { scope } }).then(data),
  createCart: (body) => http.post('/carts', body).then(data),
  previewInvite: (code) => http.get(`/carts/invite/${enc(code)}`).then(data),
  joinInvite: (code) => http.post(`/carts/invite/${enc(code)}/join`).then(data),

  getCart: (id) => http.get(`/carts/${enc(id)}`).then(data),
  setItem: (id, productId, qty) => http.put(`/carts/${enc(id)}/items/${enc(productId)}`, { qty }).then(data),

  leave: (id, version) => http.post(`/carts/${enc(id)}/leave`, { version }).then(data),
  lock: (id, version) => http.post(`/carts/${enc(id)}/lock`, { version }).then(data),
  confirm: (id, version, quoteId) => http.post(`/carts/${enc(id)}/confirm`, { version, quoteId }).then(data),
  order: (id, version) => http.post(`/carts/${enc(id)}/order`, { version }).then(data),
  ready: (id, version) => http.post(`/carts/${enc(id)}/ready`, { version }).then(data),
  cancel: (id, version) => http.post(`/carts/${enc(id)}/cancel`, { version }).then(data),
};
