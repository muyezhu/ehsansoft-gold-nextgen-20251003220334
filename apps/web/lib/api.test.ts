import { api, apiEndpoints, handleApiError } from './api';

// Mock the entire 'axios' instance used by 'api'
// Or, more precisely, mock the methods of our 'api' instance
jest.mock('./api', () => {
  const originalModule = jest.requireActual('./api');
  return {
    ...originalModule,
    api: {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      patch: jest.fn(),
      delete: jest.fn(),
      create: jest.fn().mockReturnThis(), // if 'api' is an axios instance created with axios.create()
      interceptors: {
        request: { use: jest.fn(), eject: jest.fn() },
        response: { use: jest.fn(), eject: jest.fn() },
      },
      defaults: { headers: { common: {} } }, // Add any other properties 'api' might have
    },
  };
});

// Cast the mocked api to jest.Mocked<typeof api> for type safety if using TypeScript heavily elsewhere
const mockedApi = api as jest.Mocked<typeof api>;

describe('apiEndpoints.admin', () => {
  afterEach(() => {
    // Clear all mock call history after each test
    jest.clearAllMocks();
  });

  describe('getUserDetails', () => {
    const userId = 'test-user-123';

    it('should call api.get with the correct URL', async () => {
      mockedApi.get.mockResolvedValueOnce({ data: { id: userId, name: 'Test User' } });
      await apiEndpoints.admin.getUserDetails(userId);
      expect(mockedApi.get).toHaveBeenCalledTimes(1);
      expect(mockedApi.get).toHaveBeenCalledWith(`/admin/users/${userId}`);
    });

    it('should return user data on successful API call', async () => {
      const mockUserData = { id: userId, name: 'Test User', email: 'test@example.com' };
      mockedApi.get.mockResolvedValueOnce({ data: mockUserData });

      const response = await apiEndpoints.admin.getUserDetails(userId);

      expect(response.data).toEqual(mockUserData);
    });

    it('should handle API errors correctly', async () => {
      const mockError = {
        isAxiosError: true,
        response: { status: 404, data: { detail: 'User not found' } },
        message: 'Request failed with status code 404',
      };
      mockedApi.get.mockRejectedValueOnce(mockError);

      try {
        await apiEndpoints.admin.getUserDetails(userId);
      } catch (error) {
        const formattedError = handleApiError(error);
        expect(formattedError.status).toBe(404);
        expect(formattedError.message).toBe('User not found');
      }
      expect(mockedApi.get).toHaveBeenCalledWith(`/admin/users/${userId}`);
    });
  });

  describe('updateUserStatus', () => {
    const userId = 'test-user-456';

    it('should call api.patch with the correct URL and payload for activating user', async () => {
      mockedApi.patch.mockResolvedValueOnce({ data: { success: true } });
      await apiEndpoints.admin.updateUserStatus(userId, true);
      expect(mockedApi.patch).toHaveBeenCalledTimes(1);
      expect(mockedApi.patch).toHaveBeenCalledWith(`/admin/users/${userId}/status`, { is_active: true });
    });

    it('should call api.patch with the correct URL and payload for deactivating user', async () => {
      mockedApi.patch.mockResolvedValueOnce({ data: { success: true } });
      await apiEndpoints.admin.updateUserStatus(userId, false);
      expect(mockedApi.patch).toHaveBeenCalledTimes(1);
      expect(mockedApi.patch).toHaveBeenCalledWith(`/admin/users/${userId}/status`, { is_active: false });
    });

    it('should return success data on successful API call', async () => {
      const mockSuccessData = { message: 'Status updated' };
      mockedApi.patch.mockResolvedValueOnce({ data: mockSuccessData });

      const response = await apiEndpoints.admin.updateUserStatus(userId, true);

      expect(response.data).toEqual(mockSuccessData);
    });

    it('should handle API errors correctly when updating status', async () => {
      const mockError = {
        isAxiosError: true,
        response: { status: 500, data: { detail: 'Server error' } },
        message: 'Request failed with status code 500',
      };
      mockedApi.patch.mockRejectedValueOnce(mockError);

      try {
        await apiEndpoints.admin.updateUserStatus(userId, true);
      } catch (error) {
        const formattedError = handleApiError(error);
        expect(formattedError.status).toBe(500);
        expect(formattedError.message).toBe('Server error');
      }
      expect(mockedApi.patch).toHaveBeenCalledWith(`/admin/users/${userId}/status`, { is_active: true });
    });
  });
});
