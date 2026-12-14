import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Price, QuantitySelector, Rating } from '../src/components/ui';

describe('UI components', () => {
  it('shows the original price struck through when discounted', () => {
    render(<Price price={7900} compareAtPrice={9900} />);
    expect(screen.getByText('$79.00')).toBeInTheDocument();
    expect(screen.getByText('$99.00')).toHaveClass('line-through');
  });

  it('clamps the quantity selector to its limits', () => {
    const onChange = vi.fn();
    render(<QuantitySelector value={3} max={3} onChange={onChange} />);
    expect(screen.getByLabelText('Increase quantity')).toBeDisabled();
    fireEvent.click(screen.getByLabelText('Decrease quantity'));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('labels ratings for screen readers', () => {
    render(<Rating value={4} count={12} />);
    expect(screen.getByLabelText('Rated 4 out of 5')).toBeInTheDocument();
    expect(screen.getByText('(12)')).toBeInTheDocument();
  });
});
