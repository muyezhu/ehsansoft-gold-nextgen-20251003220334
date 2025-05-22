# MelliGold NextGen Todo List

## High Priority

### Dashboard UI
- ✅ Replace static dashboard metrics with API-fed data
- ✅ Fix widget type mismatches - "Unknown widget: priceChart" appearing
- ✅ Implement data fetching for all widgets
- ✅ Add functionality to Quick Actions - Buy/Sell, Deposit/Withdraw
- ✅ Connect frontend widgets to API endpoints

### Forms & Validation
- ✅ Implement core API endpoints for critical flows
- ✅ Add proper form validation with Zod schemas
- ✅ Add error handling for common scenarios (e.g., insufficient funds)

### Admin Functions
- ✅ Make Admin Orders Management functional with proper API
- ✅ Integrate KYC Management with API endpoints
- ✅ Create admin dashboard stats API endpoint
- ✅ Implement user management with search/filter capabilities
- ✅ Connect admin analytics to API data
- ✅ Add trading control functionality (halt/resume)

### Security
- ✅ Enforce admin RBAC on all routes
- ✅ Implement Next.js middleware protection for admin routes
- ✅ Create proper unauthorized pages for access denials

### Testing
- ✅ Expand automated tests
- ✅ Set up Playwright E2E with authenticated contexts

## Medium Priority

### User Experience
- ✅ Add loading states to all API integrations
- ✅ Create better error messages for API failures
- ✅ Enhance empty states for lists and tables
- ✅ Add toast notifications for action feedback

### Documentation
- ✅ Generate API documentation with examples
- ✅ Create usage guides for key components
- ✅ Document state management patterns
- ✅ Add README for running the dev environment

### Responsive Design
- ✅ Add horizontal scrolling for tables on mobile
- ✅ Fix modals appearing too large on mobile
- ✅ Ensure multi-step forms display properly on smaller screens
- ✅ Add responsive behavior to all dashboard widgets

### Internationalization
- ✅ Ensure all frontend text uses the i18n framework
- ✅ Add RTL support for Persian language
- ✅ Fix text overflow issues in translated content
- ✅ Add locale switcher in user settings

### Performance
- ✅ Implement dynamic imports for heavy modules
- ✅ Add frontend caching for repeated API calls
- ✅ Optimize image loading and processing
  - ✅ Create enhanced Image component with lazy loading, WebP support, and proper fallbacks
  - ✅ Add responsive image sizing with appropriate srcSet and sizes attributes
  - ✅ Implement blur-up image loading for better perceived performance
  - ✅ Add RTL-aware image handling
  - ✅ Create ImageUpload component with preview, validation and optimization
- ✅ Analyze and reduce bundle size

### Dev Experience
- ✅ Improve cross-platform dev startup script
- ✅ Add more comprehensive ESLint rules
- Add pre-commit hooks for linting
- Set up automated PR checks

## Lower Priority

### UI Polish
- Add subtle animations for state changes
- Improve dark mode consistency
- Enhance table filtering visuals
- Create consistent icon usage guidelines

### Analytics
- Implement frontend usage analytics
- Add user journey tracking
- Create funnel analysis for conversions
- Set up automated reporting

### Accessibility
- Conduct a full a11y audit
- ✅ Add keyboard navigation support
- ✅ Implement screen reader compatibility
- Ensure proper color contrast throughout

### Code Quality
- ✅ Remove deprecated/unused code
- 🔄 Refactor authentication usage patterns
- ✅ Align frontend and backend models with shared types
- 🔄 Increase TypeScript strictness

### System Health
- Add client-side error reporting
- Implement performance monitoring
- Create health check endpoints
- Set up automated alerts for critical systems

Below is a **prioritized task list** derived from the issues above. Tasks are categorized by area, with an urgency rating:

| **Category**           | **Task**                                                                                                                                                                                                                                                                        | **Priority**  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| **Dashboard UI**       | Replace static dashboard metrics (admin & user) with API-fed data. Connect user counts, orders, revenue to backend stats.                                                                                                                                                       | **High** 🟢   |
| **Dashboard UI**       | Fix widget type mismatches (e.g. use `"chart"` instead of `"price-chart"`) to eliminate "Unknown widget" placeholders.                                                                                                                                                          | **High** 🟢   |
| **Dashboard UI**       | Implement data fetching for all widgets: live price ticker, price chart, wallet balances, recent transactions, news, notifications, favorites. Use existing services or create new API routes as needed.                                                                        | **High** 🟢   |
| **Dashboard UI**       | Add functionality to Quick Actions (Buy/Sell → open trade form, Deposit/Withdraw → funds pages). Ensure buttons navigate or trigger intended flows.                                                                                                                             | **High** 🟢   |
| **Admin Functions**    | Make Admin User Management functional: fetch real users list via API, implement search filter, pagination controls, and modal/forms for "Add User" and "Edit User" actions. Hook up Suspend (or Delete/Deactivate) user button to an API endpoint.                              | **High** 🟢   |
| **Admin Functions**    | Make Admin Orders Management functional: fetch orders from API, implement status filter (query backend for pending/completed, etc.), enable "View" (maybe navigate to an order detail page), and wire Approve/Reject buttons for pending orders.                                | **High** 🟢   |
| **Admin Functions**    | Integrate KYC Management fully: ensure the admin KYC page uses the Next.js API routes (which proxy to FastAPI) rather than direct Prisma. After approving/rejecting via the UI, reflect the change immediately in the table (optimistic update or refetch).                     | **Medium** 🟡 |
| **Forms & Validation** | Audit all forms for validation and error handling. Implement front-end validation where missing (e.g. profile forms, contact forms). Enhance user feedback on errors (display error messages from API) uniformly using `<FormMessage>` or toast.                                | **Medium** 🟡 |
| **Forms & Validation** | Ensure critical flows (trade, withdrawal, deposit) actually call backend APIs. Replace any simulated API calls with real integration to the trading engine or payment service, and handle responses (e.g. insufficient funds error on withdrawal).                              | **High** 🟢   |
| **Responsive Design**  | Review and fix responsive issues: add horizontal scrolling for tables on mobile, test all pages in mobile view. Implement responsive behavior for modals and multi-step forms (e.g., ensure the trade form modal fits on smaller screens).                                      | **Medium** 🟡 |
| **Responsive Design**  | Implement RTL support for Persian: add `dir="rtl"` for Persian locale pages, and adjust component styling as needed (check alignment, icon orientation, etc.). Possibly introduce a language toggle in UI as a stretch goal.                                                    | **Low** 🔵    |
| **Code Quality**       | Remove deprecated/unused code: delete `.bak` files and legacy `archived-node-api` folder from active codebase to reduce confusion. Clean up placeholder routes returning 501 (disable or guard them).                                                                           | **High** 🟢   |
| **Code Quality**       | Refactor authentication usage: unify on one approach (likely Auth0 SPA SDK + NextJS API routes). Remove NextAuth leftovers if not used, or fully integrate NextAuth if chosen. Ensure `isAdmin` determination is consistent (via roles/permissions claim) and documented.       | **High** 🟢   |
| **Code Quality**       | Align front/back models: create shared TS types for User, Transaction, Order, etc. Update front-end interfaces to match FastAPI schemas (e.g., use union types for status fields, ensure optional fields handled). This will prevent integration errors.                        | **High** 🟢   |
| **Code Quality**       | Increase TypeScript strictness: enable stricter compiler checks and eliminate "any" where possible. Add ESLint rules to catch missing types or unused vars.                                                                                                                     | **Medium** 🟡 |
| **Performance**        | Implement dynamic imports for heavy modules (Chart library, rich text editor, Map component) to reduce bundle size. Use Next's `next/dynamic` with SSR false for those components.                                                                                              | **Medium** 🟡 |
| **Performance**        | Introduce frontend caching (SWR/React Query): cache common data (prices, user profile, etc.) to avoid redundant fetches and provide instant UI updates. Tune refetch intervals for live data (e.g., price ticker every 30s).                                                    | **Medium** 🟡 |
| **Performance**        | Optimize backend calls: ensure N+1 queries are avoided (e.g., the KYC list fetching user info – maybe join in SQL instead of loop with `User.get` each time). Add database indexes for fields used in filtering (user\_id, status on transactions/KYC, etc.).                   | **Medium** 🟡 |
| **Performance**        | Set up monitoring for performance: add profiling in dev, and use Lighthouse to catch any render-blocking resources or large assets. Implement the backlog's suggestion of a `/metrics` endpoint (Prometheus) later for server performance.                                      | **Low** 🔵    |
| **Security**           | Enforce admin RBAC on all routes: double-check every admin page and API has proper admin checks (AuthGuard or backend dependency). Also ensure regular users cannot access admin components via URL (test by hacking front-end state).                                          | **High** 🟢   |
| **Security**           | Implement rate limiting on critical APIs (login, trade) as mentioned in docs. This may be at the API gateway level, but at least document it or use existing FastAPI middleware. Also consider adding CSRF protection for state-changing Next API routes (if cookies are used). | **Medium** 🟡 |
| **Testing**            | Expand automated tests dramatically: target at least 50% coverage short-term, with key flows covered. Write unit tests for components and backend logic, plus integration tests for major user stories (buying gold, withdrawing funds, admin approving KYC, etc.).             | **High** 🟢   |
| **Testing**            | Set up Playwright E2E with authenticated contexts: test login and role-based access (e.g., user cannot access /admin, admin can). Create reusable auth state to speed up tests. Integrate these tests into CI pipeline.                                                         | **High** 🟢   |
| **Dev Experience**     | Improve documentation: Update README with setup steps, env configuration (referencing `docs/environment-variables.md`), and usage examples. Include screenshots or GIFs for UI if helpful.                                                                                      | **Medium** 🟡 |
| **Dev Experience**     | Provide scripts or tools for common tasks: e.g., a single command to start both front and back-end (maybe via Turborepo `npm run dev`), a script to seed the database with test data (admin user, etc.), and linters/formatters.                                                | **Medium** 🟡 |
| **Dev Experience**     | Implement pre-commit hooks or CI checks for linting and formatting to maintain code consistency. For example, auto-run ESLint/Prettier on commit and flake8/black for Python.                                                                                                   | **Low** 🔵    |
| **Dev Experience**     | Clean up environment management: ensure `.env.example` is comprehensive, remove any sensitive values (use placeholders), and possibly unify dev configuration so that the front-end can proxy to the back-end easily (through next.config.js or Vercel rewrites).               | **Medium** 🟡 |

**Legend:** 🟢 High Priority (must-fix for core functionality or security), 🟡 Medium Priority (important for polish and maintainability), 🔵 Low Priority (nice-to-have enhancements).

Each of these tasks addresses the issues identified in the audit. By tackling the high priority items first (broken features, missing integrations, critical security gaps), the application will move from a semi-prototype state to a functional product. Medium priority tasks will improve user experience and code robustness, while low priority ones will add shine and future-proofing.

Finally, it's recommended to adopt an iterative approach: as features are fixed and tests are added, continuously re-audit new code and adjust priorities. With a solid foundation in place, MelliGold NextGen will be more maintainable, scalable, and reliable for end-users and developers alike.
