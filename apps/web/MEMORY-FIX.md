# Next.js Memory Allocation Fix

## Problem

The Next.js development server was encountering memory-related errors during compilation:

```
RangeError: Array buffer allocation failed
```

This error occurs when Node.js cannot allocate enough memory for the application, particularly during webpack compilation with large projects.

## Solution

The following changes have been implemented to fix the memory allocation issues:

### 1. Increased Node.js Memory Limit

Added `NODE_OPTIONS="--max-old-space-size=4096"` to `.env.local` to increase the memory limit to 4GB.

### 2. Created Helper Scripts

- `start-dev.js`: A Node.js script that starts Next.js with increased memory allocation
- `start-dev.bat`: A Windows batch file for easy execution with increased memory

### 3. Updated package.json

Modified the `dev` script to use the new memory-optimized starter script.

### 4. Optimized Webpack Configuration

Updated `next.config.js` with webpack optimizations:
- Set deterministic module and chunk IDs
- Reduced parallelism to decrease memory pressure

## Usage

You can start the development server using any of these methods:

```bash
# Using npm script (recommended)
npm run dev

# Using the batch file directly (Windows)
.\start-dev.bat
```

## Additional Recommendations

If you continue to experience memory issues:

1. Consider splitting your application into smaller modules
2. Reduce the number of large dependencies
3. Optimize image and asset imports
4. Increase the memory allocation further if your system has available RAM
5. Use the production build (`npm run build` followed by `npm start`) which is more memory efficient