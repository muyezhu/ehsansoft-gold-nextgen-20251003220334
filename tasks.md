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

