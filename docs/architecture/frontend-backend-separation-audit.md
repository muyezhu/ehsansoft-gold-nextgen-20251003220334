# Frontend/Backend Separation of Concerns Audit

## Executive Summary

This audit examines the current separation of concerns between the Next.js frontend and FastAPI backend in the MelliGold NextGen application. Our primary goal is to ensure that business logic resides in the backend, while presentation logic stays in the frontend.

## Key Findings

1. **Direct Database Access from Frontend Routes**: Several Next.js API routes directly access the database, bypassing the backend API.
2. **Business Logic in Frontend**: Critical business operations (user registration, wallet management) are implemented directly in frontend code.
3. **Inconsistent API Proxying**: Some routes correctly proxy to backend API while others reimplement logic.
4. **Data Transformation Logic**: Heavy data processing is sometimes done on the frontend.
5. **Validation Duplication**: Input validation is often duplicated between frontend and backend.

## Detailed Analysis

### 1. Direct Database Access from Frontend

**Example: `apps/web/app/api/dashboard/settings/route.ts`**

```typescript
// Retrieve dashboard settings from database
const dashboardSettings = await prisma.userDashboardSettings.findUnique({
  where: {
    userId: userId
  }
});
```

**Recommendation**: This should be proxied to a backend API endpoint that handles database operations.

### 2. Business Logic in Frontend

**Example: `apps/web/app/register/page.tsx`**

```typescript
// Create profile record
const { error: profileError } = await supabase
  .from('profiles')
  .insert({
    id: userId,
    full_name: fullName,
    phone: formattedPhone,
    created_at: new Date().toISOString()
  });

// Create initial wallet
const { error: walletError } = await supabase
  .from('wallets')
  .insert({
    user_id: userId,
    cash_balance: 0,
    gold_balance: 0,
    created_at: new Date().toISOString()
  });
```

**Recommendation**: User registration should be handled by a backend endpoint that ensures all required operations (profile creation, wallet initialization) occur atomically.

### 3. Inconsistent API Proxying

**Good Example: `apps/web/app/api/trading/order/route.ts`**

```typescript
// Forward order to backend API
const apiUrl = process.env.API_URL || 'http://localhost:8000/api/v1';
const response = await fetch(`${apiUrl}/orders`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${accessToken}`
  },
  body: JSON.stringify(orderData)
});
```

**Bad Example: `apps/web/app/api/wallet/route.ts`**

```typescript
// Get user's wallet
const { data: wallet, error } = await supabase
  .from('wallets')
  .select('*')
  .eq('user_id', userId)
  .single();
```

**Recommendation**: All frontend API routes should proxy to backend API endpoints instead of implementing data access logic directly.

### 4. Data Transformation & Processing

Several components contain complex data transformation logic that should be handled server-side:

- Price calculations with tax/fees
- Transaction categorization and summarization
- Portfolio performance calculations

**Recommendation**: Move complex data transformations to backend endpoints, returning pre-processed data to the frontend.

### 5. Validation Duplication

Input validation is often duplicated between frontend components and backend endpoints, creating potential inconsistencies.

**Recommendation**: Create shared validation schemas that can be used for documentation and client-side validation, while ensuring the backend is the source of truth.

## Implementation Plan

### Short-term Actions (1-2 weeks)

1. **Create Backend Endpoints**: Develop missing backend API endpoints for all frontend routes currently accessing the database directly.
2. **Refactor Critical Routes**: Prioritize moving business logic from the registration and wallet management flows to the backend.
3. **Standardize Auth Flow**: Ensure all API calls use the same authentication pattern.

### Medium-term Actions (1-2 months)

1. **Proxy Pattern Implementation**: Refactor all frontend API routes to use the proxy pattern, forwarding requests to backend API.
2. **Shared Validation Library**: Create a shared validation library for use by both frontend and backend.
3. **Business Logic Migration**: Systematically move all remaining business logic from frontend to backend.

### Long-term Vision

1. **Frontend as Thin Client**: Evolve the architecture such that the frontend is primarily concerned with presentation, user interaction, and state management.
2. **Backend as Business Engine**: Consolidate all business logic, validation, and data access in the backend API.
3. **API Contract Testing**: Implement comprehensive API contract testing to ensure consistent interfaces.

## Conclusion

The current architecture has several instances where proper separation of concerns is not maintained. By implementing the recommendations in this report, we can achieve a cleaner architecture that improves maintainability, security, and scalability.

The backend should serve as a comprehensive API that handles all business logic and data access, while the frontend should focus on presentation and user experience. This separation will make the codebase more maintainable and enable independent scaling of frontend and backend components. 