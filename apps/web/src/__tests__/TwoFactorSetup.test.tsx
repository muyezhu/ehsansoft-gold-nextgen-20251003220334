import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { TwoFactorSetup } from '@/components/security/TwoFactorSetup';
import { toast } from '@/components/ui/use-toast';
import * as mfaUtils from '@/lib/mfa';

// Mock the components
jest.mock('@/components/security/TwoFactorVerificationForm', () => ({
  TwoFactorVerificationForm: ({ onComplete, onBack }: any) => (
    <div data-testid="verification-form">
      <button data-testid="complete-verification" onClick={() => onComplete(['ABCD-1234', 'EFGH-5678'])}>
        Complete Verification
      </button>
      <button data-testid="back-button" onClick={onBack}>
        Back
      </button>
    </div>
  ),
}));

jest.mock('@/components/security/RecoveryCodesComponent', () => ({
  RecoveryCodesComponent: ({ recoveryCodes, onFinish }: any) => (
    <div data-testid="recovery-codes">
      {recoveryCodes.map((code: string, index: number) => (
        <div key={index}>{code}</div>
      ))}
      <button data-testid="finish-button" onClick={onFinish}>
        Finish
      </button>
    </div>
  ),
}));

// Mock fetch
global.fetch = jest.fn();
global.window.confirm = jest.fn();
global.window.prompt = jest.fn();

// Mock toast
jest.mock('@/components/ui/use-toast', () => ({
  toast: jest.fn(),
}));

describe('TwoFactorSetup', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetch as jest.Mock).mockImplementation((url) => {
      if (url === '/api/auth/2fa/status') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ twoFactorEnabled: false }),
        });
      }
      return Promise.resolve({
        ok: false,
        json: () => Promise.resolve({ error: 'Mock error' }),
      });
    });
  });

  it('renders the initial state correctly', async () => {
    render(<TwoFactorSetup />);
    
    // Should show loading state initially
    expect(screen.getByText(/loading authentication settings/i)).toBeInTheDocument();
    
    // Wait for status check to complete
    await waitFor(() => {
      expect(screen.getByText(/two-factor authentication is disabled/i)).toBeInTheDocument();
    });
    
    // Should show enable button
    const enableButton = screen.getByRole('button', { name: /enable/i });
    expect(enableButton).toBeInTheDocument();
  });

  it('handles enabling 2FA flow correctly', async () => {
    // Mock successful setup and verify requests
    (fetch as jest.Mock).mockImplementation((url) => {
      if (url === '/api/auth/2fa/status') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ twoFactorEnabled: false }),
        });
      } else if (url === '/api/auth/2fa/setup') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ 
            success: true,
            qrCodeUrl: 'data:image/png;base64,mockQrCode' 
          }),
        });
      }
      return Promise.resolve({
        ok: false,
        json: () => Promise.resolve({ error: 'Unexpected URL' }),
      });
    });

    render(<TwoFactorSetup />);
    
    // Wait for status check to complete
    await waitFor(() => {
      expect(screen.getByText(/two-factor authentication is disabled/i)).toBeInTheDocument();
    });
    
    // Click enable button
    const enableButton = screen.getByRole('button', { name: /enable/i });
    fireEvent.click(enableButton);
    
    // Should go to verification step
    await waitFor(() => {
      expect(screen.getByTestId('verification-form')).toBeInTheDocument();
    });
    
    // Complete verification
    fireEvent.click(screen.getByTestId('complete-verification'));
    
    // Should go to recovery codes step
    await waitFor(() => {
      expect(screen.getByTestId('recovery-codes')).toBeInTheDocument();
    });
    
    // Finish setup
    fireEvent.click(screen.getByTestId('finish-button'));
    
    // Should show toast and return to intro with enabled state
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Setup complete',
    }));
  });

  it('handles disabling 2FA correctly', async () => {
    // Mock initial state as enabled and successful disable request
    (fetch as jest.Mock).mockImplementation((url) => {
      if (url === '/api/auth/2fa/status') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ twoFactorEnabled: true }),
        });
      } else if (url === '/api/auth/2fa/disable') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ 
            success: true,
            message: 'Two-factor authentication has been disabled'
          }),
        });
      }
      return Promise.resolve({
        ok: false,
        json: () => Promise.resolve({ error: 'Unexpected URL' }),
      });
    });
    
    // Mock confirm and prompt
    (window.confirm as jest.Mock).mockReturnValue(true);
    (window.prompt as jest.Mock).mockReturnValue('123456');

    render(<TwoFactorSetup />);
    
    // Wait for status check to complete
    await waitFor(() => {
      expect(screen.getByText(/two-factor authentication is enabled/i)).toBeInTheDocument();
    });
    
    // Click disable button
    const disableButton = screen.getByRole('button', { name: /disable/i });
    fireEvent.click(disableButton);
    
    // Should show toast
    await waitFor(() => {
      expect(toast).toHaveBeenCalledWith(expect.objectContaining({
        title: 'Success',
        description: 'Two-factor authentication has been disabled',
      }));
    });
  });

  it('handles errors during setup', async () => {
    // Mock failed setup request
    (fetch as jest.Mock).mockImplementation((url) => {
      if (url === '/api/auth/2fa/status') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ twoFactorEnabled: false }),
        });
      } else if (url === '/api/auth/2fa/setup') {
        return Promise.resolve({
          ok: false,
          json: () => Promise.resolve({ error: 'Setup failed' }),
        });
      }
      return Promise.resolve({
        ok: false,
        json: () => Promise.resolve({ error: 'Unexpected URL' }),
      });
    });

    render(<TwoFactorSetup />);
    
    // Wait for status check to complete
    await waitFor(() => {
      expect(screen.getByText(/two-factor authentication is disabled/i)).toBeInTheDocument();
    });
    
    // Click enable button
    const enableButton = screen.getByRole('button', { name: /enable/i });
    fireEvent.click(enableButton);
    
    // Should show toast with error
    await waitFor(() => {
      expect(toast).toHaveBeenCalledWith(expect.objectContaining({
        title: 'Setup failed',
        description: 'Setup failed',
        variant: 'destructive',
      }));
    });
  });
}); 