import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextResponse } from 'next/server';
import { GET } from './route';

// Create a custom response type that includes the data property for testing
type TestResponse = {
  status: number;
  json: () => Promise<any>;
  data: {
    success: boolean;
    data?: any[];
    error?: string;
  };
};

// Mock the NextResponse
vi.mock('next/server', () => {
  return {
    NextResponse: {
      json: vi.fn((data: any) => ({ 
        status: 200, 
        json: () => Promise.resolve(data),
        data 
      }))
    }
  };
});

describe('Gold Price API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return gold price data with default period', async () => {
    // Create a mock request
    const mockRequest = {
      url: 'https://example.com/api/market/gold-price'
    } as unknown as Request;

    // Call the API
    const response = await GET(mockRequest) as unknown as TestResponse;
    
    // Verify the response
    expect(response.data).toBeDefined();
    expect(response.data.success).toBe(true);
    expect(response.data.data).toBeDefined();
    expect(Array.isArray(response.data.data)).toBe(true);
    expect(response.data.data?.length).toBeGreaterThan(0);
  });

  it('should return gold price data for day period', async () => {
    // Create a mock request with period=day
    const mockRequest = {
      url: 'https://example.com/api/market/gold-price?period=day'
    } as unknown as Request;

    // Call the API
    const response = await GET(mockRequest) as unknown as TestResponse;
    
    // Verify the response
    expect(response.data.success).toBe(true);
    expect(response.data.data?.length).toBeGreaterThan(20); // Should have hourly data points
  });

  it('should return gold price data for week period', async () => {
    // Create a mock request with period=week
    const mockRequest = {
      url: 'https://example.com/api/market/gold-price?period=week'
    } as unknown as Request;

    // Call the API
    const response = await GET(mockRequest) as unknown as TestResponse;
    
    // Verify the response
    expect(response.data.success).toBe(true);
    expect(response.data.data?.length).toBeGreaterThan(5); // Should have daily data points for a week
  });

  it('should return gold price data for month period', async () => {
    // Create a mock request with period=month
    const mockRequest = {
      url: 'https://example.com/api/market/gold-price?period=month'
    } as unknown as Request;

    // Call the API
    const response = await GET(mockRequest) as unknown as TestResponse;
    
    // Verify the response
    expect(response.data.success).toBe(true);
    expect(response.data.data?.length).toBeGreaterThan(20); // Should have daily data points for a month
  });

  it('should return gold price data for year period', async () => {
    // Create a mock request with period=year
    const mockRequest = {
      url: 'https://example.com/api/market/gold-price?period=year'
    } as unknown as Request;

    // Call the API
    const response = await GET(mockRequest) as unknown as TestResponse;
    
    // Verify the response
    expect(response.data.success).toBe(true);
    expect(response.data.data?.length).toBeGreaterThan(10); // Should have monthly data points
  });

  it('should handle errors gracefully', async () => {
    // Mock console.error to prevent output during tests
    const consoleErrorMock = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    // Create a failing mock request
    const mockRequest = {
      url: 'https://example.com/api/market/gold-price',
      // Create a property that throws when accessed
      get searchParams() {
        throw new Error('Test error');
      }
    } as unknown as Request;

    // Call the API
    const response = await GET(mockRequest) as unknown as TestResponse;
    
    // Verify error response
    expect(response.data.success).toBe(false);
    expect(response.data.error).toBe('Failed to fetch gold price data');
    
    // Restore console.error
    consoleErrorMock.mockRestore();
  });
}); 