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
