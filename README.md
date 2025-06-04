# MelliGold NextGen

A modern Next.js monorepo project with a Python API backend for implementing dynamic dashboards for admin and user interfaces.

## Project Overview

MelliGold NextGen is a comprehensive platform featuring:

1. **Dynamic Dashboards**: Customizable interfaces for both admins and users with drag-and-drop functionality
2. **Gold Trading Platform**: Tools for buying, selling, and managing gold assets
3. **User Management**: Complete user authentication, profile management, and KYC verification
4. **Wallet System**: Financial management for various currency types

## Key Features

### Dynamic Admin Dashboard
- Drag-and-drop widget arrangement via React Grid Layout
- Customizable layouts for different screen sizes
- Server-side persistence with localStorage fallback
- Real-time data integration
- Editing mode for personalized dashboard arrangement

### Dynamic User Dashboard
- Persian-language interface
- Responsive layouts adapting to device sizes
- Widget customization for personalized experience
- Real-time financial data visualization

### Backend Support
- REST API endpoints for dashboard settings
- Prisma models for data persistence
- Error handling with graceful degradation
- Authentication integration

## Testing

### End-to-End Testing
The project includes comprehensive end-to-end tests using Playwright. These tests cover critical user flows such as:

- User dashboard functionality
- Admin dashboard and management tools
- Trading operations
- Wallet interactions
- Authentication flows

To run the E2E tests:

```bash
# For Linux/Mac
cd apps/web && ./playwright/run-tests.sh

# For Windows
cd apps/web && .\playwright\run-tests.ps1
```

Alternatively, you can use the npm scripts:

```bash
cd apps/web
pnpm test:e2e          # Run all tests
pnpm test:e2e:ui       # Run with UI mode
pnpm test:e2e:debug    # Run with debug mode
pnpm test:e2e:user     # Run only user tests
pnpm test:e2e:admin    # Run only admin tests
```

See [apps/web/playwright/README.md](apps/web/playwright/README.md) for more details about the testing approach.

## Enhanced Components

### Widget Management
- Various widget types for different data visualization needs
- Widget settings component for adding/removing dashboard widgets
- Fine-grained widget configuration options

## Recommended Enhancements

Based on the current implementation, here are recommended enhancements to further improve the system:

### User Management Improvements
- Enhanced role-based access control for admin features
- Multi-factor authentication using NextAuth.js
- User activity logging for security auditing
- Advanced KYC verification flow with status tracking

### Dashboard Enhancement
- More widget types (charts, metrics, alerts)
- Widget sharing between users
- Dashboard templates for quick setup
- Real-time collaboration features

### Financial Services
- Enhanced wallet management with more currency types
- Transaction history with advanced filtering
- Recurring buy/sell orders
- Price alerts and notifications

### Content Management
- Complete CMS for managing static pages
- Blog management with rich text editing
- Multi-language support for all content
- SEO optimization tools

### Analytics Expansion
- User behavior analytics dashboard
- Business intelligence reports
- Custom report builder
- Export capabilities for reports

### Security Enhancements
- Enhanced encryption for sensitive data
- Advanced rate limiting
- Comprehensive audit logging
- Security event monitoring

## Getting Started

1. Clone the repository
2. Install dependencies with `pnpm install`
3. Set up environment variables
4. Run the development server with `pnpm dev`

## Contributing

Please read our contribution guidelines before submitting pull requests.

## License

This project is licensed under the [LICENSE](LICENSE) file in the repository root.

## Acknowledgements

- The MelliGold team
- All contributors who have helped with the development of this platform

## Documentation Site

The MelliGold documentation is available at `/docs`. The documentation site includes:

- API reference documentation for both v1 (stable) and v2 (beta) 
- User guides and tutorials
- Full-text search across all documentation
- Dark/light mode support
- Versioning support for API documentation

Key features of the documentation site:

1. **Content Management**: Markdown-based content with frontmatter for metadata
2. **Search**: Full-text search across all documentation using FlexSearch
3. **Versioning**: Easy switching between API versions (v1 and v2)
4. **Responsive Design**: Mobile-friendly layout with collapsible navigation
5. **Theming**: Dark/light mode support

To start the documentation site in development mode:

```bash
cd apps/docs && pnpm dev
```

The documentation site will be available at http://localhost:3001.

See [apps/docs/README.md](apps/docs/README.md) for more details.

## Database Setup and Configuration

The project now includes a fully configured Prisma ORM setup with schema definitions and seeding capabilities.

### Prerequisites

1. PostgreSQL installed and running
2. Node.js 18 or newer
3. pnpm package manager

Before running the setup script, define the database password and JWT secret as
environment variables:

```bash
export POSTGRES_PASSWORD=your_postgres_password
export JWT_SECRET_KEY=your_jwt_secret
```

### Setting up the Database

**On Windows:**

```bash
# Run the PowerShell setup script
.\scripts\setup-database.ps1
```

**On Linux/macOS:**

```bash
# Make the script executable if needed
chmod +x scripts/setup-database.sh

# Run the setup script
./scripts/setup-database.sh
```

**Alternatively, you can run the individual commands:**

```bash
# Generate Prisma client
npx prisma generate

# Create and apply migrations
npx prisma migrate dev --name initial

# Seed the database with initial data
npx prisma db seed
```

### Database Management

The project includes several npm scripts for database management:

```bash
# Generate Prisma client
pnpm db:generate

# Create a new migration
pnpm db:migrate your_migration_name

# Push schema changes directly to database (development only)
pnpm db:push

# Reset the database (deletes all data and runs migrations again)
pnpm db:reset

# Seed the database with initial data
pnpm db:seed

# Open Prisma Studio to view and edit data
pnpm db:studio
```

### Demo Credentials

To try the application locally with the seed data:

1. Seed the database:

   ```bash
   pnpm db:seed
   ```

2. Start the development server:

   ```bash
   pnpm dev
   ```

3. Visit `http://localhost:3000` and log in using one of the accounts seeded by the script:

   - **Admin:** `admin@example.com`
   - **Demo User:** `demo@example.com`

   The default password for both accounts is `password`.

### Schema Overview

The database schema includes models for:

- User authentication and profiles
- Two-factor authentication
- KYC verification
- Financial transactions and wallets
- Content management
- Audit logging with tamper-evident hash chaining
- Dashboard customization

The schema is defined in `prisma/schema.prisma` and the seed data is in `prisma/seed.ts`.
