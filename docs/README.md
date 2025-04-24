# MelliGold NextGen Platform

A modern, secure trading platform for precious metals with real-time pricing, physical delivery tracking, and robust KYC/AML compliance.

## Key Features

### Security & Authentication
- Secure user authentication with Auth0 integration
- Multi-factor authentication
- Role-based access control
- KYC/AML verification through SumSub integration

### Trading Features
- Real-time gold price updates via WebSockets
- Automatic buy/sell orders
- Recurring purchase plans
- Gold wallet with transaction history
- Fiat currency deposit/withdrawal

### User Experience
- Responsive, mobile-first design
- Multi-step processes with intuitive steppers
- Real-time notifications
- Comprehensive dashboard
- RTL support for Persian language

### Physical Delivery
- Order tracking with status updates
- SMS notifications for delivery status changes
- Map integration for delivery tracking
- Secure verification process

## Technology Stack

### Frontend
- Next.js 14 with App Router
- React 18 with Server Components
- TailwindCSS for styling
- shadcn/ui component library
- TypeScript for type safety
- Recharts for data visualization

### Backend
- FastAPI for RESTful endpoints
- WebSockets for real-time data
- Redis for caching and pub/sub
- PostgreSQL for persistent storage
- Celery for background tasks

### Infrastructure
- Docker for containerization
- CI/CD with GitHub Actions
- Monitoring with Prometheus & Grafana
- AWS for cloud infrastructure

## Getting Started

Please refer to the [Development Guide](./development.md) for setup instructions.

## Recent Improvements

- Implementation of KYC/AML verification with SumSub
- Real-time price chart with WebSocket integration
- Physical delivery tracking with status visualization
- Stepper component for multi-step processes
- Performance optimizations across the platform

See [Improvements Log](./improvements.md) for detailed information on recent updates. 