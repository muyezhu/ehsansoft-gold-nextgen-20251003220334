# MelliGold NextGen Web App

This is the web frontend for the MelliGold NextGen platform, a comprehensive gold trading and investment platform.

## Features

### Gold Wallet
The gold wallet allows users to:
- View their current gold balance and its value in Toman
- See real-time gold price updates via WebSocket connection
- Visualize price trends with an interactive chart
- Track transaction history with advanced filtering options
- Buy and sell gold securely

#### Implementation Details
The gold wallet consists of several components:

1. **Main Page (`/customer/wallet/gold/page.tsx`)**: Integrates all components and manages tab navigation.

2. **Live Price Updates (`LivePriceUpdate.tsx`)**: 
   - Connects to WebSocket API to display real-time gold price
   - Shows price changes with visual indicators
   - Handles connection status and error states

3. **Transaction History (`TransactionHistory.tsx`)**: 
   - Displays transaction history with filtering by date and type
   - Implements search functionality
   - Features pagination for large transaction histories

4. **Chart Visualization**: 
   - Uses HTML Canvas to render a responsive price chart
   - Supports data point visualization and grid layout
   - Optimized for performance with proper scaling

## Auth0 Integration

This project uses Auth0 for authentication. The integration is set up as follows:

### Configuration

Create a `.env.local` file in the `apps/web` directory with the following variables:

```
# Auth0 Configuration
AUTH0_SECRET=your-auth0-secret-key-for-cookie-encryption
AUTH0_BASE_URL=http://localhost:3000
AUTH0_ISSUER_BASE_URL=https://your-auth0-domain.auth0.com
AUTH0_CLIENT_ID=your-auth0-client-id
AUTH0_CLIENT_SECRET=your-auth0-client-secret
AUTH0_AUDIENCE=https://api.melligold.com
APP_BASE_URL=http://localhost:3000
```

You will need to create an Auth0 application in the Auth0 dashboard and add the following URLs:
- **Allowed Callback URLs**: `http://localhost:3000/api/auth/callback`
- **Allowed Logout URLs**: `http://localhost:3000`

### Components

The Auth0 integration includes:

1. **Auth0 Client**: Set up in `src/lib/auth0.ts`, creating a client that handles authentication.

2. **Auth0 Middleware**: Configured in `middleware.ts` to protect routes that require authentication.

3. **Auth0 API Routes**: Implemented in `src/app/api/auth/[...auth0]/route.ts` to handle authentication flows.

4. **Auth0 Hook**: Created in `src/lib/hooks/useAuth0.ts` for accessing authentication state in components.

5. **Auth Buttons**: Implemented in `src/components/ui/AuthButtons.tsx` for login, signup, and logout.

6. **User Provider**: Added to the app's providers in `src/app/providers.tsx`.

### Protected Routes

The following routes are protected and require authentication:
- `/dashboard/*`
- `/wallet/*`
- `/activity/*`
- `/trading/*`
- `/funds/*`
- `/delivery/*`
- `/security/*`
- `/automatic-buysell/*`
- `/fast-buy/*`

### Usage in Components

To access authentication state in a client component:

```tsx
'use client';

import { useAuth0 } from '@/lib/hooks/useAuth0';

export function MyComponent() {
  const { user, isAuthenticated, isLoading } = useAuth0();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <div>Please log in</div>;
  }

  return <div>Welcome, {user?.name}!</div>;
}
```

## Development

### Prerequisites
- Node.js 18+
- pnpm (package manager)

### Setup
```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev
```

### Environment Variables
Create a `.env.local` file with the following variables:
```
NEXT_PUBLIC_API_URL=https://api.melligold.com
NEXT_PUBLIC_API_WS_URL=wss://api.melligold.com/ws
```

## Architecture

The application follows a modern React architecture with:
- Next.js 13+ (App Router)
- React Server Components with strategic client components
- TailwindCSS for styling
- Authentication via Auth0
- Real-time updates via WebSockets
- API communication with Axios

## Future Improvements

- Add unit and integration tests for components
- Implement proper error boundaries and fallbacks
- Add accessibility improvements
- Optimize for different viewport sizes
- Complete WebSocket implementation for price alerts
