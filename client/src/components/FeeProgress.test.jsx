import { render, screen } from '@testing-library/react';
import { FeeProgress } from './FeeProgress';

describe('FeeProgress', () => {
  it('shows the amount still needed for free delivery from server values', () => {
    render(<FeeProgress subtotalPaise={16900} remainingPaise={3000} />);
    expect(screen.getByText('₹30')).toBeInTheDocument();
    expect(screen.getByText(/more for free delivery/)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '85');
  });
  it('shows free delivery unlocked at ₹199 while handling is still shared', () => {
    render(<FeeProgress subtotalPaise={19900} remainingPaise={0} />);
    expect(screen.getByText(/Free delivery unlocked/)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  });
  it('prompts to add items when the cart is empty', () => {
    render(<FeeProgress subtotalPaise={0} remainingPaise={19900} />);
    expect(screen.getByText(/Add items to start the pool/)).toBeInTheDocument();
  });
});
