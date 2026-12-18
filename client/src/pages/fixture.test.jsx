import { screen } from '@testing-library/react';
import lockedCart from '../../../docs/fixtures/locked-cart.json';
import myCarts from '../../../docs/fixtures/my-carts.json';
import me from '../../../docs/fixtures/me.json';
import { api } from '../api';
import { renderApp } from '../test/utils';

// Uses the shared contract fixtures from docs/fixtures (v1.1) with no mock API.
beforeEach(() => {
  localStorage.setItem('cartpool.token', 'fixture-token');
  vi.spyOn(api, 'me').mockResolvedValue(me.data);
  vi.spyOn(api, 'products').mockResolvedValue([]);
  vi.spyOn(api, 'listCarts').mockImplementation(async (scope) => (scope === 'mine' ? myCarts.data : []));
});
afterEach(() => vi.restoreAllMocks());

describe('v1.1 locked cart fixture (Ravi)', () => {
  it('renders the frozen bill with locked controls', async () => {
    vi.spyOn(api, 'getCart').mockResolvedValue(lockedCart.data);
    renderApp('/carts/cart1');
    expect(await screen.findByRole('heading', { name: 'Evening snacks' })).toBeInTheDocument();
    expect(screen.getByText('Final quote')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Simulate payment of ₹34.50' })).toBeInTheDocument();
    expect(screen.getByText('Noodles × 1')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Add one/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Host tools')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Lock cart/ })).not.toBeInTheDocument();
    expect(screen.getByText('0/2 confirmed.', { exact: false })).toBeInTheDocument();
  });

  it.each([1, 2])('renders the guest confirmation state with %i of 2 confirmed', async (count) => {
    vi.spyOn(api, 'getCart').mockResolvedValue({
      ...lockedCart.data, confirmedCount: count, canOrder: false,
      myBill: { ...lockedCart.data.myBill, confirmed: true },
    });
    renderApp('/carts/cart1');
    await screen.findByRole('heading', { name: 'Evening snacks' });
    if (count === 2) {
      expect(screen.getByText('All payments confirmed', { exact: true })).toBeInTheDocument();
      expect(screen.getByText(/You confirmed.*All payments confirmed/)).toBeInTheDocument();
      expect(screen.getByText('Waiting for Asha to place the order.')).toBeInTheDocument();
      expect(screen.queryByText(/Waiting for others/)).not.toBeInTheDocument();
      expect(screen.queryByText('Awaiting payments')).not.toBeInTheDocument();
    } else {
      expect(screen.getByText('Awaiting payments')).toBeInTheDocument();
      expect(screen.getByText(/Waiting for others/)).toBeInTheDocument();
    }
    expect(screen.queryByRole('button', { name: /Place order/ })).not.toBeInTheDocument();
  });

  it.each([
    [0, 'Awaiting payments', 'Pay within'],
    [2, 'All payments confirmed', 'Paid'],
  ])('board card with %i of 2 confirmed says %s', async (confirmedCount, badge, column) => {
    api.listCarts.mockImplementation(async (scope) => (scope === 'mine' ? [{ ...myCarts.data[0], confirmedCount }] : []));
    renderApp('/');
    expect(await screen.findByText(badge)).toBeInTheDocument();
    expect(screen.getByText(column)).toBeInTheDocument();
    if (confirmedCount === 2) expect(screen.getByText('2/2')).toBeInTheDocument();
  });

  it('shows the cart under My carts on the board', async () => {
    renderApp('/');
    expect(await screen.findByText('Evening snacks')).toBeInTheDocument();
    expect(screen.getByText('Awaiting payments')).toBeInTheDocument();
    expect(screen.getByText('Unlocked')).toBeInTheDocument();
  });
});
