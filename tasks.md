# Post-Audit Implementation Tasks

The following tasks address gaps identified during the audit. Each task lists affected files/components, estimated effort, and dependencies.

## 1. Replace Mock Frontend Data with Real API Calls
- **Description**: Remove placeholder data and mock API responses in user-facing pages (delivery tracking, contact form, melligold media/path, FAQ, etc.) and connect them to FastAPI endpoints.
- **Files**: `apps/web/app/physical/delivery/**/*`, `apps/web/app/contact-us/page.tsx`, `apps/web/app/melligold/*/page.tsx`, `apps/web/app/faq/page.tsx`, `apps/web/app/delivery/page.tsx`, `apps/web/app/api/market/gold-price/route.ts`, `apps/web/app/api/admin/orders/sse/route.ts`, `apps/web/app/api/ws/risk/route.ts`, `apps/web/lib/services/kyc/documentClassificationService.ts`.
- **Effort**: L
- **Depends on**: Backend endpoints providing the required data.

## 2. Implement Prisma Model for AccountDeletionRequest
- **Description**: Add missing `AccountDeletionRequest` model to `prisma/schema.prisma` and update API routes and seed data accordingly.
- **Files**: `prisma/schema.prisma`, `apps/web/app/api/user/account/route.ts`, migration scripts.
- **Effort**: M
- **Depends on**: Database migration.

## 3. Finalize Admin KYC Components
- **Description**: Replace temporary `KycRequestTable` and `KycDetailModal` placeholders with production-ready components, including pagination and document download links.
- **Files**: `apps/web/app/admin/kyc/page.tsx`, `apps/web/components/admin/kyc/*`.
- **Effort**: M
- **Depends on**: Fully implemented KYC API routes.

## 4. Remove Mock Implementations from Backend
- **Description**: Replace mock price feeds, withdrawal bank transfer stub, and test scripts with real integrations.
- **Files**: `apps/api/app/routers/prices.py`, `apps/api/app/routers/withdrawal.py`, `apps/api/app/scripts/populate_historical_gold_prices.py`, `apps/api/app/routers/admin/orders.py`.
- **Effort**: L
- **Depends on**: External service credentials and business logic.

## 5. Fix Linting and Build Configuration
- **Description**: Resolve `pnpm lint` failure by converting ESM configs (e.g., `next.config.js`) to `.cjs` or using ES imports. Ensure lint and test scripts run cleanly.
- **Files**: `apps/web/next.config.js`, workspace configs.
- **Effort**: S
- **Depends on**: None.

## 6. Improve Accessibility of Navbar and Dashboard
- **Description**: Make navigation items keyboard focusable and add ARIA labels. Audit components for color contrast and screen reader text.
- **Files**: `apps/web/components/Navbar.tsx`, `apps/web/components/dashboard/Navbar.tsx`, global styles.
- **Effort**: M
- **Depends on**: None.

## 7. Optimize Bundle Size and Performance
- **Description**: Introduce dynamic imports for rarely used widgets, enable image optimization, and memoize expensive components.
- **Files**: various components under `apps/web/components` and `apps/web/app`.
- **Effort**: M
- **Depends on**: Build pipeline.

## 8. Add Server-Side i18n Implementation
- **Description**: Replace dummy server-side translation logic with a real i18next backend so translations work in server components.
- **Files**: `apps/web/i18n/config.ts`.
- **Effort**: S
- **Depends on**: Translation files.

## 9. Document Demo Credentials
- **Description**: Update README with seed user credentials (`admin@example.com` / `demo@example.com`) and instructions to run `pnpm db:seed` then log in.
- **Files**: `README.md`.
- **Effort**: S
- **Depends on**: Working seed script.

## 10. Audit WebSocket & SSE Security
- **Description**: Harden WebSocket routes (`/api/ws/risk`) and SSE endpoints to check auth and rate limits; remove sample data.
- **Files**: `apps/web/app/api/ws/risk/route.ts`, `apps/web/app/api/admin/orders/sse/route.ts`.
- **Effort**: M
- **Depends on**: User auth tokens and proper backend events.


## 11. Replace Mock Delivery Data with Real DB Queries
- **Description**: Replace `DELIVERY_STATUSES` and `mockOrders` in the delivery page with real data loaded via Prisma.
- **Files**: `apps/web/app/delivery/page.tsx`, `prisma/schema.prisma` (add `DeliveryOrder` model), related API route.
- **Effort**: M
- **Depends on**: Delivery tables migration.

## 12. Remove Sample Notification Data
- **Description**: Query notifications from the database instead of returning `mockNotifications`.
- **Files**: `apps/web/app/api/notifications/route.ts`, dashboard components.
- **Effort**: S
- **Depends on**: Seeded notification records.

## 13. Implement Admin Dashboard Stats via Prisma
- **Description**: Compute dashboard metrics (total users, orders, volume) using Prisma queries.
- **Files**: `apps/web/app/api/admin/dashboard/stats/route.ts`, admin dashboard widgets.
- **Effort**: M
- **Depends on**: Seeded order and user data.

## 14. Replace Mock User and Order APIs with CRUD
- **Description**: Remove `generateMockUsers` and `generateMockOrders` logic and implement real CRUD handlers using Prisma.
- **Files**: `apps/web/app/api/admin/users/route.ts`, `apps/web/app/api/admin/orders/route.ts`.
- **Effort**: L
- **Depends on**: Authentication and existing models.

## 15. Wire Withdrawal History to Database
- **Description**: Fetch withdrawal transactions from the backend instead of using `mockTransactions`.
- **Files**: `apps/web/app/customer/withdrawal/list/page.tsx`, withdrawal API routes.
- **Effort**: M
- **Depends on**: Completed withdrawal endpoints.

## 16. Use Real Gold Price History
- **Description**: Replace `mockPriceHistory` with data from `/api/market/gold-price`.
- **Files**: `apps/web/app/customer/wallet/gold/page.tsx`, `apps/web/app/api/market/gold-price/route.ts`.
- **Effort**: S
- **Depends on**: Price history API availability.

## 17. Persist Payment Methods
- **Description**: Store and retrieve user payment methods from the database instead of the `mockCards` array.
- **Files**: `apps/web/app/api/user/payment-methods/route.ts`, `prisma/schema.prisma`.
- **Effort**: M
- **Depends on**: Migration for payment methods table.

## 18. Clean Prisma Schema Merge Markers
- **Description**: Remove stray merge conflict markers from `prisma/schema.prisma` and regenerate the client.
- **Files**: `prisma/schema.prisma`.
- **Effort**: S
- **Depends on**: None.

## 19. Seed Demo KYC Requests
- **Description**: Add example KYC requests in `prisma/seed.ts` so the admin dashboard has initial entries.
- **Files**: `prisma/seed.ts`.
- **Effort**: S
- **Depends on**: KYC models.

## 20. Add Zod Validation to Forms
- **Description**: Ensure all forms use Zod schemas and display validation errors to users.
- **Files**: various pages under `apps/web/app/customer` and `apps/web/app/admin`.
- **Effort**: M
- **Depends on**: ApiClient hooks.

## 21. Enhance Accessibility of Navigation and Modals
- **Description**: Add ARIA labels and keyboard focus management to navigation and modal components.
- **Files**: `apps/web/components/Navbar.tsx`, modal components under `apps/web/components`.
- **Effort**: M
- **Depends on**: None.

## 22. Dynamically Import Heavy Charts
- **Description**: Load chart libraries using `next/dynamic` to reduce bundle size.
- **Files**: chart widgets in `apps/web/components`.
- **Effort**: M
- **Depends on**: Next.js bundling.

## 23. Document Environment Variables in README
- **Description**: Expand `.env.sample` and README with required environment variables and setup instructions.
- **Files**: `.env.sample`, `README.md`.
- **Effort**: S
- **Depends on**: None.

