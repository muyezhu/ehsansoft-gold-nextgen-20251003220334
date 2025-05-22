# Expert-Level Analysis Prompt for MelliGold NextGen Repository

## Primary Objective
Conduct a comprehensive expert-level analysis of the MelliGold NextGen repository, focusing on making the user dashboard and admin dashboard fully functional with dynamic components. Identify and fix issues across UI/UX, functionality, API integration, and development setup.

## Analysis Process

### 1. Project Structure Analysis
```
Perform a deep analysis of the project structure:
- Map the application architecture and identify key components
- Examine the relationship between frontend components and API endpoints
- Identify interdependencies between packages in the monorepo
- Assess the organization of components, hooks, and utility functions
- Evaluate the implementation of the app directory structure in Next.js
```

### 2. Dashboard Functionality Audit

#### User Dashboard Components
```
Analyze the user dashboard implementation:
- Examine apps/web/components/dashboard/UserDashboard.tsx and related files
- Identify all widget components and their data dependencies
- Check each button and interactive element for proper event handlers
- Verify if data fetching is implemented correctly for each widget
- Assess if components use static mock data instead of API calls
- Check if the dashboard layout persists user customizations
```

#### Admin Dashboard Components
```
Analyze the admin dashboard implementation:
- Examine apps/web/app/admin/dashboard/page.tsx and related components
- Verify that admin controls perform appropriate actions
- Check if data tables have proper sorting, filtering, and pagination
- Identify if analytics widgets connect to real data sources
- Assess if user management functions (CRUD operations) are complete
- Verify that admin actions trigger appropriate API calls
```

### 3. API Integration Review
```
Perform a comprehensive API integration analysis:
- Map all frontend data requirements to existing API endpoints
- Identify missing API endpoints needed for UI components
- Check error handling in API calls
- Verify authentication and authorization in API requests
- Assess the implementation of loading states during API calls
- Evaluate data caching strategies
- Check webhook implementations and reliability
```

### 4. UI/UX Component Testing
```
Test all UI components for functionality and usability:
- Verify every button has a proper onClick handler
- Check form validation and submission logic
- Test error states and error message display
- Verify loading indicators appear appropriately
- Assess accessibility compliance (ARIA attributes, keyboard navigation)
- Check responsive behavior on different screen sizes
- Verify theme switching functionality
```

### 5. Authentication and Security Review
```
Analyze the authentication implementation:
- Verify the login flow works correctly
- Check session management and token refresh logic
- Assess role-based access control implementation
- Verify protected routes are properly guarded
- Check for security vulnerabilities in the authentication process
- Verify two-factor authentication implementation
```

### 6. Development Environment Issues
```
Identify and fix development setup problems:
- Debug issues with start-dev.js in both web and docs packages
- Check for dependency conflicts in package.json files
- Verify environment variable configuration
- Assess build process and identify memory issues
- Check for proper error reporting during development
```

### 7. Dependency Analysis
```
Perform a thorough dependency audit:
- Identify outdated dependencies in package.json
- Check for security vulnerabilities
- Find unused dependencies that can be removed
- Verify version consistency across packages
- Assess build size impact of dependencies
```

## Implementation Tasks

### Core Priority: Make Dashboards Dynamic
```
Focus on making all dashboard elements dynamic:
1. Implement or fix API endpoints for each dashboard widget
2. Replace static mock data with API calls
3. Add proper loading and error states
4. Implement real-time updates where appropriate
5. Ensure all buttons and controls trigger correct actions
```

### Specific Implementation Tasks
```
- Fix the market trends widget to fetch real gold price data
- Implement notifications widget with real-time updates
- Connect wallet balance widget to wallet API
- Make transaction history interactive with filtering and pagination
- Implement full CRUD operations for admin user management
- Connect admin analytics widgets to real backend data
- Fix any broken API endpoints
- Implement missing API endpoints
- Add proper error handling throughout the application
```

### Development Setup Fixes
```
- Fix start-dev.js to properly handle Next.js startup
- Resolve node module resolution issues
- Standardize environment variable requirements
- Implement proper development proxies for API calls
- Fix memory issues during development and build
```

## Output Requirements

Generate a detailed report containing:
1. A comprehensive list of identified issues categorized by component/area
2. Specific code locations needing attention (file paths and line numbers)
3. Recommended solutions for each issue with code examples
4. A prioritized action plan focusing on highest-impact changes first
5. A dependency update plan addressing conflicts and vulnerabilities

## Implementation Strategy
```
1. Begin by fixing critical development environment issues to enable effective work
2. Address API endpoint implementation for dashboard widgets
3. Update UI components to use dynamic data from APIs
4. Systematically fix all button functionality and interactive elements
5. Implement proper error handling and loading states
6. Address performance and optimization issues
7. Implement tests for critical functionality
``` 