import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { loginAs, renderApp, useMockApi } from '../test/utils';
import { api } from '../api';
import { advanceMockClock, mockState } from '../mocks/adapter';

beforeEach(() => useMockApi());

const bill = () => within(screen.getByRole('heading', { name: 'Your bill' }).closest('section'));

describe('login and invite links', () => {
  it('shows failed credentials inline', async () => {
    renderApp('/login');
    await userEvent.type(screen.getByLabelText('Email'), 'ravi@example.test');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That email and password do not match.');
    expect(screen.getByTestId('location')).toHaveTextContent('/login');
  });

  it('preserves /join/:code through login and resumes the invite', async () => {
    renderApp('/join/demoA12345');
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/login?next=%2Fjoin%2FdemoA12345'));
    expect(screen.getByText(/Log in to join the cart/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Email'), 'ravi@example.test');
    await userEvent.type(screen.getByLabelText('Password'), 'CartPoolDemo1!');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('heading', { name: 'Evening snacks' })).toBeInTheDocument();
    expect(screen.getByText(/Asha invited you to/)).toBeInTheDocument();
  });

  it('explains when an invite belongs to another hostel', async () => {
    loginAs('user-sana');
    renderApp('/join/demoA12345');
    expect(await screen.findByText('This cart belongs to another hostel.')).toBeInTheDocument();
  });

  it('a 401 on a protected screen clears the session and returns to login with the path', async () => {
    localStorage.setItem('cartpool.token', 'mock-token.user-ravi');
    renderApp('/');
    await screen.findByText('Open in your hostel');
    // Simulate the token being revoked on the server.
    mockState().users.find((u) => u.id === 'user-ravi').id = 'gone';
    await userEvent.click(screen.getByRole('button', { name: 'Join Evening snacks' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/login?next=%2F'));
    expect(localStorage.getItem('cartpool.token')).toBeNull();
  });
});

describe('the two-shopper demo', () => {
  it('Ravi joins from the board, adds ₹30 noodles and sees free delivery unlock', async () => {
    loginAs('user-ravi');
    renderApp('/');
    expect(await screen.findByText('Hosted by Asha · Hostel A reception')).toBeInTheDocument();
    const nearbyCart = screen.getByRole('button', { name: 'Join Evening snacks' }).closest('li');
    expect(within(nearbyCart).getByText('₹30')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Join Evening snacks' }));
    expect(await screen.findByRole('heading', { name: 'Add your items' })).toBeInTheDocument();
    expect(bill().getByText('Estimate until locked')).toBeInTheDocument();

    await userEvent.click(await screen.findByRole('button', { name: 'Add one Noodles' }));
    await waitFor(() => expect(bill().getByText(/Free delivery unlocked/)).toBeInTheDocument());
    expect(bill().getByText('₹34.50')).toBeInTheDocument(); // Ravi pays
    expect(bill().getByText('₹94')).toBeInTheDocument(); // alone
    expect(bill().getByText('₹59.50')).toBeInTheDocument(); // saved
    expect(bill().getByText('₹4.50')).toBeInTheDocument(); // fee share
  });

  it('serialises rapid clicks so the last quantity wins', async () => {
    loginAs('user-asha');
    renderApp('/carts/cart1');
    const add = await screen.findByRole('button', { name: 'Add one Biscuits' });
    await userEvent.click(add);
    await userEvent.click(add);
    await userEvent.click(add);
    await waitFor(() => expect(screen.queryByText('Saving…')).not.toBeInTheDocument());
    const asha = mockState().carts[0].participants.find((p) => p.userId === 'user-asha');
    expect(asha.items.find((i) => i.productId === 'biscuits').qty).toBe(3);
    expect(screen.getByTestId('qty-Biscuits')).toHaveTextContent('3');
  });

  it('allows two shoppers to confirm from the same cart version and ignores a repeat', async () => {
    const cart = mockState().carts[0];
    cart.participants.push({ userId: 'user-ravi', items: [{ productId: 'noodles', name: 'Noodles', qty: 1, pricePaise: 3000 }], confirmed: false });
    loginAs('user-asha');
    const locked = await api.lock(cart.id, cart.version);
    await api.confirm(cart.id, locked.version, locked.quoteId);
    loginAs('user-ravi');
    const paid = await api.confirm(cart.id, locked.version, locked.quoteId);
    expect(paid.confirmedCount).toBe(2);
    expect(paid.version).toBe(locked.version + 2);
    expect(await api.confirm(cart.id, locked.version, locked.quoteId)).toMatchObject({ confirmedCount: 2, version: paid.version });
  });

  it('runs lock → blocked placement → confirm → order → pickup', async () => {
    // Ravi joins and adds noodles directly in the mock.
    const cart = mockState().carts[0];
    cart.participants.push({ userId: 'user-ravi', items: [{ productId: 'noodles', name: 'Noodles', qty: 1, pricePaise: 3000 }], confirmed: false });
    cart.version += 1;

    loginAs('user-asha');
    renderApp('/carts/cart1');
    await userEvent.click(await screen.findByRole('button', { name: 'Lock cart and collect payments' }));
    expect(await screen.findByText('The quote is locked')).toBeInTheDocument();
    expect(bill().getByText('Final quote')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Add one/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Place order (0/2 paid)' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Simulate payment of ₹173.50' }));
    expect(await screen.findByText(/You confirmed/)).toBeInTheDocument();

    expect(screen.getByText('Awaiting payments')).toBeInTheDocument();
    expect(screen.getByText(/Waiting for others/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Place order (1/2 paid)' })).toBeDisabled();

    // Ravi confirms elsewhere; the next refresh shows the order can be placed.
    const p = cart.participants.find((x) => x.userId === 'user-ravi');
    p.confirmed = true;
    cart.version += 1;
    await screen.findByText('Everyone has confirmed', {}, { timeout: 6000 });
    expect(screen.getByText('All payments confirmed', { exact: true })).toBeInTheDocument();
    expect(screen.getByText(/You confirmed.*All payments confirmed/)).toBeInTheDocument();
    expect(screen.queryByText(/Waiting for others/)).not.toBeInTheDocument();
    expect(screen.queryByText('Awaiting payments')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Place order' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: 'Place order' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Mark ready for pickup' }));
    expect(await screen.findByText('Ready for pickup', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText('Collect your items at Hostel A reception.')).toBeInTheDocument();
  }, 10000);
});

describe('server-driven states and errors', () => {
  it('cancels an unpaid order after the payment window and explains why', async () => {
    const cart = mockState().carts[0];
    cart.participants.push({ userId: 'user-ravi', items: [{ productId: 'noodles', name: 'Noodles', qty: 1, pricePaise: 3000 }], confirmed: false });
    advanceMockClock(31 * 60000); // past the add-items and payment deadlines
    loginAs('user-ravi');
    renderApp('/carts/cart1');
    expect(await screen.findByText('Cart cancelled')).toBeInTheDocument();
    expect(screen.getByText(/payment window closed before everyone confirmed/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Simulate payment/ })).not.toBeInTheDocument();
  });

  it('tells members when the host cancelled, and lists the reason on the board', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    loginAs('user-asha');
    renderApp('/carts/cart1');
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel cart' }));
    expect(await screen.findByText('The host cancelled this cart. Nobody was charged.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: '← Hostel board' }));
    expect(await screen.findByText('Cancelled by host')).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('closes an empty cart at its deadline and says so', async () => {
    mockState().carts[0].participants[0].items = [];
    advanceMockClock(16 * 60000);
    loginAs('user-asha');
    renderApp('/carts/cart1');
    expect(await screen.findByText(/reached its deadline with no items/)).toBeInTheDocument();
  });

  it('shows a stale-version conflict and refreshes the cart', async () => {
    loginAs('user-asha');
    renderApp('/carts/cart1');
    const lock = await screen.findByRole('button', { name: 'Lock cart and collect payments' });
    mockState().carts[0].version += 3; // someone else changed the cart
    await userEvent.click(lock);
    expect(await screen.findByText('The cart just changed')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lock cart and collect payments' })).toBeEnabled();
  });

  it('shows a reason when an item edit fails because the cart locked', async () => {
    loginAs('user-asha');
    renderApp('/carts/cart1');
    const add = await screen.findByRole('button', { name: 'Add one Milk' });
    mockState().carts[0].status = 'locked';
    await userEvent.click(add);
    expect(await screen.findByText('This cart is locked, so items can no longer change.')).toBeInTheDocument();
  });

  it('only lets the host see host tools', async () => {
    loginAs('user-ravi');
    const cart = mockState().carts[0];
    cart.participants.push({ userId: 'user-ravi', items: [], confirmed: false });
    renderApp('/carts/cart1');
    await screen.findByRole('heading', { name: 'Add your items' });
    expect(screen.queryByText('Host tools')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Leave cart' })).toBeInTheDocument();
  });
});
