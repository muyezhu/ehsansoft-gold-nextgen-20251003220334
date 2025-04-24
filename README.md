# MelliGold NextGen Platform

MelliGold NextGen is a modern gold trading platform built with Next.js, React, and TypeScript. It allows users to securely buy, sell, and manage gold assets with a focus on security, transparency, and ease of use.

## Features

- **User Authentication**: Secure login and registration with Auth0 and MFA support
- **Gold Wallet**: Manage gold balance, view transaction history
- **Price Tracking**: Real-time gold price updates and historical price charts
- **Bank Cards Management**: Add and manage bank cards for deposits and withdrawals
- **Automatic Buy/Sell**: Set up rules for automatic gold purchases or sales
- **Security**: Advanced security features including 2FA, rate limiting, and blockchain verification

## Recently Added Components

The platform now includes the following reusable UI components:

- **LineChart**: A lightweight charting component built with Canvas for performance
- **DatePicker**: A customizable date picker with RTL support and localization
- **DateRangePicker**: A date range selector built on top of the DatePicker
- **MapboxPicker**: A location selector with search functionality and fallback for when Mapbox API is unavailable
- **Stepper**: A component for multi-step forms and processes

## Project Structure

This is a monorepo using Turborepo with the following structure:

```
melligold-nextgen/
├── apps/
│   ├── web/         # Main web application (Next.js)
│   ├── api/         # Backend API (Node.js/Express)
│   └── docs/        # Documentation site
├── packages/
│   ├── ui/          # Shared UI components
│   ├── eslint-config/ # Shared ESLint configuration
│   └── typescript-config/ # Shared TypeScript configuration
```

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm

### Installation

1. Clone the repository:
   ```
   git clone https://github.com/yourusername/melligold-nextgen.git
   cd melligold-nextgen
   ```

2. Install dependencies:
   ```
   pnpm install
   ```

3. Set up environment variables:
   ```
   cp apps/web/.env.example apps/web/.env.local
   cp apps/api/.env.example apps/api/.env
   ```

4. Start the development server:
   ```
   pnpm dev
   ```

5. Open your browser and navigate to `http://localhost:3000`

## Technical Stack

- **Frontend**: Next.js 14+, React 18+, TailwindCSS
- **State Management**: React Context API & React Query
- **Authentication**: Auth0
- **Backend**: Node.js, Express
- **Database**: PostgreSQL, Prisma
- **Deployment**: Vercel (frontend), Docker (backend)

## Development Workflow

1. Create a new branch for your feature or bug fix:
   ```
   git checkout -b feature/your-feature-name
   ```

2. Make your changes and commit them:
   ```
   git commit -m "Add your feature"
   ```

3. Push your branch to the remote repository:
   ```
   git push origin feature/your-feature-name
   ```

4. Create a pull request on GitHub.

## Deployment

### Frontend (Web)

The frontend is automatically deployed to Vercel when changes are pushed to the main branch.

### Backend (API)

The backend API can be deployed using Docker:

```
cd apps/api
docker build -t melligold-api .
docker run -p 3001:3001 melligold-api
```

## Testing

Run tests across all packages and applications:

```
pnpm test
```

Run tests for a specific app or package:

```
pnpm --filter web test
```

## Contributing

Contributions are welcome! Please read the [CONTRIBUTING.md](CONTRIBUTING.md) file for details on our code of conduct and the process for submitting pull requests.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgements

- The MelliGold team
- All contributors who have helped with the development of this platform
