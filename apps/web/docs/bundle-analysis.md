# Bundle Analysis

This document describes how to analyze the JavaScript bundle size in the MelliGold NextGen application to help identify performance bottlenecks and optimize loading times.

## Overview

Bundle analysis helps identify:
- Large dependencies that might be slowing down page loads
- Duplicate code or libraries
- Code splitting opportunities
- Unused dependencies

## Running the Bundle Analyzer

The project is configured to use `@next/bundle-analyzer` which provides a visual representation of the bundle contents.

### Prerequisites

- Make sure you have installed all dependencies with `pnpm install`

### Commands

To generate a bundle analysis report:

```bash
# From the project root
pnpm --filter web analyze

# Or if you're already in the web directory
pnpm analyze
```

To generate a report and automatically open it in your browser:

```bash
# From the project root
pnpm --filter web analyze:open

# Or if you're already in the web directory
pnpm analyze:open
```

## Understanding the Output

The bundle analyzer generates an interactive treemap visualization that helps you understand:

1. **Size Distribution**: The size of each module (larger rectangles = larger modules)
2. **Hierarchy**: How modules are nested and imported
3. **Chunk Splitting**: How code is split into different chunks

## Common Optimization Techniques

Based on bundle analysis results, consider these optimization strategies:

### 1. Dynamic Imports

For large components or libraries that aren't needed immediately:

```javascript
// Before
import HeavyComponent from '@/components/HeavyComponent';

// After
import dynamic from 'next/dynamic';
const HeavyComponent = dynamic(() => import('@/components/HeavyComponent'), {
  ssr: false, // If component doesn't need server-side rendering
  loading: () => <LoadingPlaceholder />
});
```

### 2. Tree Shaking Optimization

Import only what you need from large libraries:

```javascript
// Before - imports the entire library
import lodash from 'lodash';

// After - imports only the specific functions needed
import debounce from 'lodash/debounce';
import throttle from 'lodash/throttle';
```

### 3. Code Splitting with Next.js App Router

The App Router automatically implements code splitting at the route level. Ensure you're using:

- Different route segments for distinct sections of your app
- Loading states for async components
- Suspense boundaries for data fetching

### 4. Reducing Duplicate Dependencies

If you notice duplicate packages:

- Check for inconsistent versions in package.json
- Consider using pnpm's hoisting capabilities
- Review imports to ensure consistent usage

## Monitoring Bundle Size Over Time

It's recommended to run bundle analysis:

- Before major releases
- When adding significant new features
- When updating major dependencies
- When performance issues are reported

## Further Reading

- [Next.js Documentation on Bundle Analysis](https://nextjs.org/docs/advanced-features/measuring-performance)
- [Webpack Bundle Analyzer Documentation](https://github.com/webpack-contrib/webpack-bundle-analyzer) 