import { render, screen } from '@testing-library/react';
import { loginAs, renderApp, useMockApi } from '../test/utils';
import { api } from '../api';
import { mockState } from '../mocks/adapter';
import { Avatar } from '../components/Avatar';

beforeEach(() => useMockApi());

async function completeDemoCart() {
  const cart = mockState().carts[0];
  cart.participants.push({ userId: 'user-ravi', items: [{ productId: 'noodles', name: 'Noodles', qty: 1, pricePaise: 3000 }], confirmed: false });
  loginAs('user-asha');
  const locked = await api.lock(cart.id, cart.version);
  await api.confirm(cart.id, locked.version, locked.quoteId);
  loginAs('user-ravi');
  const paid = await api.confirm(cart.id, locked.version, locked.quoteId);
  loginAs('user-asha');
  const ordered = await api.order(cart.id, paid.version);
  await api.ready(cart.id, ordered.version);
}

describe('savings dashboard', () => {
  it('shows a new user an empty state with zero totals', async () => {
    loginAs('user-ravi');
    renderApp('/savings');
    expect(await screen.findByText('No completed orders yet')).toBeInTheDocument();
    expect(screen.getByText('Completed orders').nextSibling).toHaveTextContent('0');
  });

  it("totals Ravi's ₹59.50 saving after the demo cart reaches pickup", async () => {
    await completeDemoCart();
    loginAs('user-ravi');
    renderApp('/savings');
    expect(await screen.findByText('Evening snacks')).toBeInTheDocument();
    expect(screen.getByText('Total saved').nextSibling).toHaveTextContent('₹59.50');
    expect(screen.getByText('Completed orders').nextSibling).toHaveTextContent('1');
    expect(screen.getByText('Delivery fees you shared').nextSibling).toHaveTextContent('₹4.50');
  });

  it('explains when the savings service is not live yet', async () => {
    vi.spyOn(api, 'savings').mockRejectedValueOnce(Object.assign(new Error('Not found'), { status: 404 }));
    loginAs('user-ravi');
    renderApp('/savings');
    expect(await screen.findByText('Savings are on the way')).toBeInTheDocument();
  });
});

describe('Avatar', () => {
  it('falls back to initials and names the person for screen readers', () => {
    render(<Avatar name="Asha Rao" />);
    expect(screen.getByRole('img', { name: 'Asha Rao' })).toHaveTextContent('AR');
  });
});
