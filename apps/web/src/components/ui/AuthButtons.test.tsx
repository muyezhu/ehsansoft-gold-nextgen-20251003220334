import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LoginButton, SignupButton, LogoutButton, AuthButtons } from './AuthButtons';
import { useAuth0 } from '../../hooks/useAuth0';

// Mock useAuth0 hook
vi.mock('../../hooks/useAuth0', () => ({
  useAuth0: vi.fn(() => ({
    isAuthenticated: false,
    user: null,
    isLoading: false,
    loginWithRedirect: vi.fn(),
    logout: vi.fn(),
  })),
}));

// Mock next/navigation
vi.mock('next/navigation', () => ({
  usePathname: vi.fn(() => '/'),
}));

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

// Get the mocked function
const mockedUseAuth0 = vi.mocked(useAuth0);

describe('LoginButton', () => {
  const mockLoginWithRedirect = vi.fn();
  
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseAuth0.mockReturnValue({
      isAuthenticated: false,
      user: null,
      isLoading: false,
      loginWithRedirect: mockLoginWithRedirect,
      logout: vi.fn(),
    });
  });

  it('renders with default text', () => {
    render(<LoginButton />);
    expect(screen.getByText('Log In')).toBeInTheDocument();
  });

  it('renders with custom text', () => {
    render(<LoginButton>Custom Login</LoginButton>);
    expect(screen.getByText('Custom Login')).toBeInTheDocument();
  });

  it('calls loginWithRedirect when clicked', () => {
    render(<LoginButton />);
    fireEvent.click(screen.getByText('Log In'));
    expect(mockLoginWithRedirect).toHaveBeenCalledTimes(1);
  });

  it('passes returnTo in appState when provided', () => {
    render(<LoginButton returnTo="/dashboard" />);
    fireEvent.click(screen.getByText('Log In'));
    expect(mockLoginWithRedirect).toHaveBeenCalledWith({
      appState: { returnTo: '/dashboard' },
    });
  });

  it('shows loading state', () => {
    mockedUseAuth0.mockReturnValue({
      isAuthenticated: false,
      user: null,
      isLoading: true,
      loginWithRedirect: mockLoginWithRedirect,
      logout: vi.fn(),
    });

    render(<LoginButton />);
    expect(screen.getByText('Log In')).toBeInTheDocument();
    // Check if button is disabled
    expect(screen.getByRole('button')).toBeDisabled();
  });
});

describe('SignupButton', () => {
  const mockLoginWithRedirect = vi.fn();
  
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseAuth0.mockReturnValue({
      isAuthenticated: false,
      user: null,
      isLoading: false,
      loginWithRedirect: mockLoginWithRedirect,
      logout: vi.fn(),
    });
  });

  it('renders with default text', () => {
    render(<SignupButton />);
    expect(screen.getByText('Sign Up')).toBeInTheDocument();
  });

  it('renders with custom text', () => {
    render(<SignupButton>Custom Signup</SignupButton>);
    expect(screen.getByText('Custom Signup')).toBeInTheDocument();
  });

  it('calls loginWithRedirect with signup hint when clicked', () => {
    render(<SignupButton />);
    fireEvent.click(screen.getByText('Sign Up'));
    expect(mockLoginWithRedirect).toHaveBeenCalledWith({
      appState: undefined,
      authorizationParams: {
        screen_hint: 'signup',
      },
    });
  });
});

describe('LogoutButton', () => {
  const mockLogout = vi.fn();
  
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseAuth0.mockReturnValue({
      isAuthenticated: true,
      user: { name: 'Test User' },
      isLoading: false,
      loginWithRedirect: vi.fn(),
      logout: mockLogout,
    });
    
    // Mock window.location.origin
    Object.defineProperty(window, 'location', {
      value: {
        origin: 'https://example.com',
      },
      writable: true,
    });
  });

  it('renders with default text', () => {
    render(<LogoutButton />);
    expect(screen.getByText('Log Out')).toBeInTheDocument();
  });

  it('renders with custom text', () => {
    render(<LogoutButton>Custom Logout</LogoutButton>);
    expect(screen.getByText('Custom Logout')).toBeInTheDocument();
  });

  it('calls logout when clicked with default returnTo', () => {
    render(<LogoutButton />);
    fireEvent.click(screen.getByText('Log Out'));
    expect(mockLogout).toHaveBeenCalledWith({
      logoutParams: {
        returnTo: 'https://example.com',
      },
    });
  });

  it('calls logout with custom returnTo when provided', () => {
    render(<LogoutButton returnTo="/login" />);
    fireEvent.click(screen.getByText('Log Out'));
    expect(mockLogout).toHaveBeenCalledWith({
      logoutParams: {
        returnTo: '/login',
      },
    });
  });
});

describe('AuthButtons', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays loading state', () => {
    mockedUseAuth0.mockReturnValue({
      isAuthenticated: false,
      user: null,
      isLoading: true,
      loginWithRedirect: vi.fn(),
      logout: vi.fn(),
    });

    render(<AuthButtons />);
    // Should display a loading spinner
    expect(document.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('displays login and signup buttons when not authenticated', () => {
    mockedUseAuth0.mockReturnValue({
      isAuthenticated: false,
      user: null,
      isLoading: false,
      loginWithRedirect: vi.fn(),
      logout: vi.fn(),
    });

    render(<AuthButtons />);
    expect(screen.getByText('Log In')).toBeInTheDocument();
    expect(screen.getByText('Sign Up')).toBeInTheDocument();
  });

  it('displays user info and logout button when authenticated', () => {
    mockedUseAuth0.mockReturnValue({
      isAuthenticated: true,
      user: { name: 'Test User', email: 'test@example.com' },
      isLoading: false,
      loginWithRedirect: vi.fn(),
      logout: vi.fn(),
    });

    render(<AuthButtons />);
    expect(screen.getByText('Test User')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Log Out')).toBeInTheDocument();
  });

  it('uses email as fallback when name is not available', () => {
    mockedUseAuth0.mockReturnValue({
      isAuthenticated: true,
      user: { email: 'test@example.com' },
      isLoading: false,
      loginWithRedirect: vi.fn(),
      logout: vi.fn(),
    });

    render(<AuthButtons />);
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });
}); 