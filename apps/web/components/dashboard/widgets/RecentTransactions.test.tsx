import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { RecentTransactionsWidget } from './RecentTransactionsWidget';
import * as React from 'react';

// Mock fetch
global.fetch = vi.fn();

// Prepare mock response data
const mockTransactions = [
  {
    id: 'tx-001',
    type: 'buy',
    amount: 0.5,
    value: 12500000,
    status: 'completed',
    date: '۱۴۰۳/۰۲/۱۵',
    currency: 'IRT'
  },
  {
    id: 'tx-002',
    type: 'sell',
    amount: 0.25,
    value: 6250000,
    status: 'completed',
    date: '۱۴۰۳/۰۲/۱۴',
    currency: 'IRT'
  },
  {
    id: 'tx-003',
    type: 'withdraw',
    amount: 5000000,
    value: 5000000,
    status: 'pending',
    date: '۱۴۰۳/۰۲/۱۳',
    currency: 'IRT'
  }
];

describe('RecentTransactionsWidget', () => {
  // Clean up mocks between tests
  beforeEach(() => {
    vi.resetAllMocks();
    
    // Mock the fetch implementation
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: mockTransactions })
    });
  });

  it('renders the widget with title', async () => {
    render(<RecentTransactionsWidget />);
    
    // Check title is rendered
    expect(screen.getByText('تراکنش‌های اخیر')).toBeInTheDocument();
  });

  it('shows loading state initially', () => {
    render(<RecentTransactionsWidget />);
    
    // Check loading state
    expect(screen.getByText(/در حال بارگذاری/i)).toBeInTheDocument();
  });

  it('fetches and displays transactions data', async () => {
    render(<RecentTransactionsWidget />);
    
    // Wait for data to load
    await waitFor(() => {
      expect(screen.queryByText(/در حال بارگذاری/i)).not.toBeInTheDocument();
    });
    
    // Check if the transactions are displayed
    expect(screen.getByText('خرید')).toBeInTheDocument();
    expect(screen.getByText('فروش')).toBeInTheDocument();
    expect(screen.getByText('برداشت')).toBeInTheDocument();
    
    // Check some specific transaction details
    expect(screen.getByText('۰.۵ گرم')).toBeInTheDocument();
    expect(screen.getByText('۶,۲۵۰,۰۰۰ تومان')).toBeInTheDocument();
  });

  it('handles API errors gracefully', async () => {
    // Mock a failed API response
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ success: false, error: 'Server error' })
    });
    
    render(<RecentTransactionsWidget />);
    
    // Wait for error to display
    await waitFor(() => {
      expect(screen.queryByText(/در حال بارگذاری/i)).not.toBeInTheDocument();
    });
    
    // Check error message is displayed
    expect(screen.getByText(/خطا در دریافت اطلاعات/i)).toBeInTheDocument();
  });

  it('renders empty state when no transactions exist', async () => {
    // Mock empty data response
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: [] })
    });
    
    render(<RecentTransactionsWidget />);
    
    // Wait for empty state to display
    await waitFor(() => {
      expect(screen.queryByText(/در حال بارگذاری/i)).not.toBeInTheDocument();
    });
    
    // Check empty state message
    expect(screen.getByText(/هیچ تراکنشی یافت نشد/i)).toBeInTheDocument();
  });
}); 