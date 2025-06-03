import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import UserDetailPage from './page'; // Import the component
import { apiEndpoints, handleApiError } from '@/lib/api'; // For mocking and potential error formatting

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useParams: jest.fn(),
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
  })),
  usePathname: jest.fn(),
  useSearchParams: jest.fn(() => ({
    get: jest.fn(),
  })),
}));

// Mock @/lib/api
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'), // Import and retain other exports like handleApiError
  apiEndpoints: {
    admin: {
      getUserDetails: jest.fn(),
      updateUserStatus: jest.fn(),
    },
  },
}));

// Mock window.alert for toast placeholder
global.alert = jest.fn();

// Helper to cast mocks
const mockedApiEndpoints = apiEndpoints as jest.Mocked<typeof apiEndpoints>;
const mockedUseParams = require('next/navigation').useParams as jest.Mock;

const mockUserDetailsActive = {
  id: 'test-user-123',
  name: 'Test User Active',
  email: 'active@example.com',
  kyc_status: 'Verified',
  is_active: true,
};

const mockUserDetailsInactive = {
  id: 'test-user-123',
  name: 'Test User Inactive',
  email: 'inactive@example.com',
  kyc_status: 'Pending',
  is_active: false,
};

describe('UserDetailPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default mock for useParams, can be overridden in specific tests
    mockedUseParams.mockReturnValue({ userId: 'test-user-123' });
  });

  describe('Data Fetching and Display', () => {
    it('should call getUserDetails with the correct userId on mount and show loading state', async () => {
      mockedApiEndpoints.admin.getUserDetails.mockReturnValue(new Promise(() => {})); // Pending promise to keep loading
      render(<UserDetailPage />);
      expect(screen.getByText('Loading user details...')).toBeInTheDocument();
      expect(mockedApiEndpoints.admin.getUserDetails).toHaveBeenCalledWith('test-user-123');
    });

    it('should display user data after successful fetch', async () => {
      mockedApiEndpoints.admin.getUserDetails.mockResolvedValue({ data: mockUserDetailsActive });
      render(<UserDetailPage />);

      await waitFor(() => {
        expect(screen.getByText(mockUserDetailsActive.name)).toBeInTheDocument();
      });
      expect(screen.getByText(`User ID: ${mockUserDetailsActive.id}`)).toBeInTheDocument();
      expect(screen.getByText(`Email: ${mockUserDetailsActive.email}`)).toBeInTheDocument();
      expect(screen.getByText(`KYC Status: ${mockUserDetailsActive.kyc_status}`)).toBeInTheDocument();
      expect(screen.getByText('Active')).toBeInTheDocument(); // is_active status
    });

    it('should display an error message if getUserDetails fails', async () => {
      const error = { response: { data: { detail: 'User not found' }, status: 404 } };
      mockedApiEndpoints.admin.getUserDetails.mockRejectedValue(error);
      render(<UserDetailPage />);

      await waitFor(() => {
        // The component uses handleApiError which might format the message
        expect(screen.getByText(/Error: User not found/i)).toBeInTheDocument();
      });
      expect(global.alert).toHaveBeenCalledWith('Error fetching user details: User not found', expect.anything(), 'destructive');
    });

     it('should display "User ID is missing" if userId is not present', () => {
      mockedUseParams.mockReturnValue({ userId: undefined });
      render(<UserDetailPage />);
      expect(screen.getByText('User ID is missing.')).toBeInTheDocument();
    });

    it('should display "User not found." if user data is null after loading', async () => {
      mockedApiEndpoints.admin.getUserDetails.mockResolvedValue({ data: null });
      render(<UserDetailPage />);
      await waitFor(() => {
        expect(screen.getByText('User not found.')).toBeInTheDocument();
      });
    });
  });

  describe('User Activation/Deactivation', () => {
    it('should render "Deactivate User" button if user is active and call updateUserStatus correctly', async () => {
      mockedApiEndpoints.admin.getUserDetails.mockResolvedValue({ data: mockUserDetailsActive });
      mockedApiEndpoints.admin.updateUserStatus.mockResolvedValue({ data: { success: true } });
      render(<UserDetailPage />);

      const button = await screen.findByRole('button', { name: /Deactivate User/i });
      expect(button).toBeInTheDocument();

      fireEvent.click(button);

      expect(button).toBeDisabled(); // Check for loading state on button
      expect(screen.getByText('Updating...')).toBeInTheDocument();


      await waitFor(() => {
        expect(mockedApiEndpoints.admin.updateUserStatus).toHaveBeenCalledWith('test-user-123', false);
      });

      // Check for status update and toast
      await waitFor(() => {
         expect(screen.getByText('Inactive')).toBeInTheDocument(); // Status text updated
      });
      expect(global.alert).toHaveBeenCalledWith('Success', 'User status updated to Inactive.', 'default');
      expect(screen.getByRole('button', { name: /Activate User/i })).toBeEnabled(); // Button text and state updated
    });

    it('should render "Activate User" button if user is inactive and call updateUserStatus correctly', async () => {
      mockedApiEndpoints.admin.getUserDetails.mockResolvedValue({ data: mockUserDetailsInactive });
      mockedApiEndpoints.admin.updateUserStatus.mockResolvedValue({ data: { success: true } });
      render(<UserDetailPage />);

      const button = await screen.findByRole('button', { name: /Activate User/i });
      expect(button).toBeInTheDocument();

      fireEvent.click(button);

      expect(button).toBeDisabled();
      expect(screen.getByText('Updating...')).toBeInTheDocument();

      await waitFor(() => {
        expect(mockedApiEndpoints.admin.updateUserStatus).toHaveBeenCalledWith('test-user-123', true);
      });

      await waitFor(() => {
        expect(screen.getByText('Active')).toBeInTheDocument();
      });
      expect(global.alert).toHaveBeenCalledWith('Success', 'User status updated to Active.', 'default');
      expect(screen.getByRole('button', { name: /Deactivate User/i })).toBeEnabled();
    });

    it('should show an error toast if updateUserStatus fails', async () => {
      mockedApiEndpoints.admin.getUserDetails.mockResolvedValue({ data: mockUserDetailsActive });
      const error = { response: { data: { detail: 'Update failed' }, status: 500 } };
      mockedApiEndpoints.admin.updateUserStatus.mockRejectedValue(error);
      render(<UserDetailPage />);

      const button = await screen.findByRole('button', { name: /Deactivate User/i });
      fireEvent.click(button);

      await waitFor(() => {
        expect(mockedApiEndpoints.admin.updateUserStatus).toHaveBeenCalled();
      });

      expect(global.alert).toHaveBeenCalledWith('Error updating status: Update failed', expect.anything(), 'destructive');
      // Status should not have changed
      expect(screen.getByText('Active')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Deactivate User/i })).toBeEnabled(); // Button re-enabled
    });
  });
});
