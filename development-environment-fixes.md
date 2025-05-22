# Development Environment Setup Fixes

## Current Development Issues

The MelliGold NextGen project currently exhibits the following development environment issues:

1. **start-dev.js Execution Issues**: Both apps/web and apps/docs have issues with their start-dev.js scripts, causing errors during development startup.
2. **JavaScript Heap Memory Errors**: Memory limitations during build and development processes.
3. **Node Module Resolution Problems**: Difficulties resolving dependencies properly.
4. **Environment Configuration**: Inconsistent environment variable usage.

## Immediate Fixes for Development Setup

### 1. Fix start-dev.js for web package

The web package start-dev.js script needs to be updated to work with any platform, especially Windows:

```javascript
// apps/web/start-dev.js

#!/usr/bin/env node

/**
 * This script starts the Next.js development server with increased memory allocation
 * and proper cross-platform support
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Set memory limit to 8GB to prevent JavaScript heap out of memory errors
process.env.NODE_OPTIONS = '--max-old-space-size=8192';

// Platform detection
const isWindows = process.platform === 'win32';
const nextBinDir = path.join(__dirname, 'node_modules', '.bin');
const nextBinPath = path.join(nextBinDir, isWindows ? 'next.cmd' : 'next');

// Clear the Next.js cache directory before starting
try {
  console.log('Clearing Next.js cache...');
  const cachePath = path.join(__dirname, '.next', 'cache');
  
  if (fs.existsSync(cachePath)) {
    // Recursive function to delete directory contents
    const deleteFolderContents = function(dirPath) {
      if (fs.existsSync(dirPath)) {
        fs.readdirSync(dirPath).forEach((file) => {
          const curPath = path.join(dirPath, file);
          if (fs.lstatSync(curPath).isDirectory()) {
            // Recursive call for directories
            deleteFolderContents(curPath);
            try { fs.rmdirSync(curPath); } catch (e) { console.warn(`Could not remove dir ${curPath}: ${e.message}`); }
          } else {
            // Delete file
            try { fs.unlinkSync(curPath); } catch (e) { console.warn(`Could not delete file ${curPath}: ${e.message}`); }
          }
        });
      }
    };
    
    deleteFolderContents(cachePath);
    console.log('Cache cleared successfully.');
  } else {
    console.log('No cache directory found.');
  }
} catch (err) {
  console.warn('Warning: Failed to clear cache:', err.message);
  console.log('Continuing with startup despite cache clearing failure...');
}

// Check if Next.js binary exists
if (!fs.existsSync(nextBinPath)) {
  console.error(`Next.js binary not found at ${nextBinPath}`);
  console.log('Checking for alternative Next.js binary locations...');
  
  // Check in workspace node_modules
  const workspaceNextBin = path.join(__dirname, '..', '..', 'node_modules', '.bin', isWindows ? 'next.cmd' : 'next');
  
  if (fs.existsSync(workspaceNextBin)) {
    console.log(`Found Next.js binary at workspace level: ${workspaceNextBin}`);
    console.log('Using workspace Next.js binary...');
    nextBinPath = workspaceNextBin;
  } else {
    // Try to use next directly through npx as a fallback
    console.log('Using npx to run Next.js as fallback...');
    
    const npxProcess = spawn(
      isWindows ? 'npx.cmd' : 'npx',
      ['next', 'dev'],
      {
        stdio: 'inherit',
        env: {
          ...process.env,
          NODE_OPTIONS: '--max-old-space-size=8192',
        }
      }
    );
    
    npxProcess.on('error', (err) => {
      console.error('Failed to start Next.js dev server using npx:', err);
      process.exit(1);
    });
    
    process.on('SIGINT', () => npxProcess.kill('SIGINT'));
    process.on('SIGTERM', () => npxProcess.kill('SIGTERM'));
    
    npxProcess.on('close', (code) => {
      process.exit(code);
    });
    
    // Skip the rest of the script since we're using npx
    return;
  }
}

// Run next with increased memory limit
console.log(`Starting Next.js development server using binary at: ${nextBinPath}`);

const nextDev = spawn(
  isWindows ? nextBinPath : process.execPath,
  isWindows ? ['dev'] : [
    '--max-old-space-size=8192',
    nextBinPath,
    'dev',
  ],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_OPTIONS: '--max-old-space-size=8192',
    },
    shell: isWindows, // Use shell for Windows
  }
);

nextDev.on('error', (err) => {
  console.error('Failed to start Next.js dev server:', err);
  
  // Fallback to using npx if direct execution fails
  console.log('Attempting to start with npx as fallback...');
  
  const npxFallback = spawn(
    isWindows ? 'npx.cmd' : 'npx',
    ['next', 'dev'],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        NODE_OPTIONS: '--max-old-space-size=8192',
      }
    }
  );
  
  npxFallback.on('error', (npxErr) => {
    console.error('Failed to start with npx fallback:', npxErr);
    process.exit(1);
  });
  
  npxFallback.on('close', (code) => {
    process.exit(code);
  });
});

nextDev.on('close', (code) => {
  process.exit(code);
});

// Handle SIGINT and SIGTERM signals
process.on('SIGINT', () => {
  nextDev.kill('SIGINT');
});

process.on('SIGTERM', () => {
  nextDev.kill('SIGTERM');
});
```

### 2. Fix start-dev.js for docs package

The docs package uses ESM imports, so we need a different approach:

```javascript
// apps/docs/start-dev.js

#!/usr/bin/env node

/**
 * This script starts the Next.js development server for the docs package
 * with proper ESM support and cross-platform compatibility
 */

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { existsSync, readdirSync, statSync, rmdirSync, unlinkSync } from 'fs';

// Get the directory name of the current module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Set memory limit to 8GB to prevent JavaScript heap out of memory errors
process.env.NODE_OPTIONS = process.env.NODE_OPTIONS || '--max-old-space-size=8192';

// Platform detection
const isWindows = process.platform === 'win32';

// Start Next.js directly using npx to avoid path issues
console.log('Starting Next.js development server using npx...');

const nextProcess = spawn(
  isWindows ? 'npx.cmd' : 'npx',
  ['next', 'dev', '--port', '3001'],
  {
    stdio: 'inherit',
    env: process.env,
    shell: true
  }
);

nextProcess.on('error', (err) => {
  console.error('Failed to start Next.js dev server:', err);
  process.exit(1);
});

nextProcess.on('close', (code) => {
  process.exit(code);
});

// Handle SIGINT and SIGTERM signals
process.on('SIGINT', () => {
  nextProcess.kill('SIGINT');
});

process.on('SIGTERM', () => {
  nextProcess.kill('SIGTERM');
});
```

### 3. Update package.json with Fallback Dev Scripts

Update the package.json files to have fallback dev scripts:

```json
// apps/web/package.json
{
  "scripts": {
    "dev": "node start-dev.js || next dev",
    "dev:fallback": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  }
}
```

```json
// apps/docs/package.json
{
  "scripts": {
    "dev": "node start-dev.js || next dev --port 3001",
    "dev:fallback": "next dev --port 3001",
    "build": "next build",
    "start": "next start --port 3001",
    "lint": "next lint"
  }
}
```

### 4. Fix Environment Configuration

Create standardized environment files:

```sh
# .env.sample (root directory)
# Core application settings
APP_ENV=development
DEBUG=true
NEXT_PUBLIC_API_URL=http://localhost:3000/api

# Database connection
DATABASE_URL=postgresql://username:password@localhost:5432/melligold

# Auth settings
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-here

# External services
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-key
```

Add environment validation in a shared utility:

```typescript
// apps/web/lib/env.ts

import { z } from 'zod';

const envSchema = z.object({
  APP_ENV: z.enum(['development', 'test', 'production']).default('development'),
  NEXT_PUBLIC_API_URL: z.string().url(),
  DATABASE_URL: z.string(),
  NEXTAUTH_URL: z.string().url(),
  NEXTAUTH_SECRET: z.string(),
  // Add other required environment variables
});

export function validateEnv() {
  try {
    return envSchema.parse(process.env);
  } catch (error) {
    console.error(
      'Invalid environment variables:',
      JSON.stringify(error.format(), null, 4)
    );
    throw new Error('Invalid environment variables');
  }
}
```

### 5. Standardize Dependencies

Audit and update core dependencies in workspace root package.json:

```json
{
  "dependencies": {
    "next": "^14.0.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "typescript": "^5.0.0",
    "eslint": "^8.0.0",
    "eslint-config-next": "^14.0.0"
  }
}
```

### 6. Create Development Setup Documentation

Create a clear setup guide for developers:

```markdown
# Development Setup Guide

## Prerequisites
- Node.js 18.x or higher
- pnpm 8.x or higher
- PostgreSQL 15.x

## Initial Setup

1. Clone the repository
   ```bash
   git clone https://github.com/ehsansoft/gold-nextgen.git
   cd gold-nextgen
   ```

2. Install dependencies
   ```bash
   pnpm install
   ```

3. Set up environment variables
   ```bash
   cp .env.sample .env
   # Edit .env with your local configuration
   ```

4. Start the development server
   ```bash
   # Start all packages
   pnpm dev
   
   # Or start individual packages
   pnpm --filter web dev
   pnpm --filter docs dev
   ```

## Troubleshooting

### Memory Issues
If you encounter JavaScript heap out of memory errors:
1. Increase Node.js memory: `export NODE_OPTIONS=--max-old-space-size=8192`
2. Clear Next.js cache: `rm -rf apps/web/.next/cache`

### Module Resolution Issues
If modules can't be resolved:
1. Delete node_modules and reinstall: `rm -rf node_modules && pnpm install`
2. Check for circular dependencies: `pnpm dlx madge --circular --extensions ts,tsx apps/web`

### Windows-Specific Issues
1. Use PowerShell or Git Bash instead of CMD
2. Use the `cross-env` package for environment variables
3. Use `start-dev.bat` for Windows-specific startup

## Using the Development Servers
- Web: http://localhost:3000
- Docs: http://localhost:3001
- API: http://localhost:3000/api
```

## Additional Environment Improvements

### 1. Create VSCode Configuration

Create a .vscode/settings.json file with standardized editor settings:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit"
  },
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "files.associations": {
    "*.css": "tailwindcss"
  }
}
```

### 2. Add Dev Container Support

Create a .devcontainer/devcontainer.json for consistent development environments:

```json
{
  "name": "MelliGold NextGen Development",
  "image": "mcr.microsoft.com/devcontainers/javascript-node:18",
  "forwardPorts": [3000, 3001, 5432],
  "postCreateCommand": "pnpm install",
  "customizations": {
    "vscode": {
      "extensions": [
        "dbaeumer.vscode-eslint",
        "esbenp.prettier-vscode",
        "bradlc.vscode-tailwindcss",
        "ms-vscode.vscode-typescript-next"
      ]
    }
  }
}
```

### 3. Add Development Scripts to Root Package.json

```json
{
  "scripts": {
    "dev": "turbo run dev",
    "dev:web": "pnpm --filter web dev",
    "dev:docs": "pnpm --filter docs dev",
    "build": "turbo run build",
    "start": "turbo run start",
    "lint": "turbo run lint",
    "clean": "turbo run clean && rm -rf node_modules",
    "clean:cache": "turbo run clean:cache && rm -rf .turbo"
  }
}
```

## Monitoring and Debugging

To help identify and fix development issues, add better error reporting and monitoring:

```typescript
// apps/web/middleware.ts (add to existing file)

export function middleware(request: NextRequest) {
  // Add development debug headers in non-production environments
  if (process.env.NODE_ENV !== 'production') {
    const response = NextResponse.next();
    response.headers.set('x-debug-url', request.url);
    response.headers.set('x-debug-date', new Date().toISOString());
    return response;
  }
  
  return NextResponse.next();
}
```

Create a debug utility for reporting errors during development:

```typescript
// apps/web/lib/debug.ts

type DebugLevel = 'info' | 'warn' | 'error';

export function debug(message: string, data?: any, level: DebugLevel = 'info') {
  if (process.env.NODE_ENV === 'production') return;
  
  const timestamp = new Date().toISOString();
  
  switch (level) {
    case 'info':
      console.log(`[DEBUG:${timestamp}]`, message, data ? data : '');
      break;
    case 'warn':
      console.warn(`[WARNING:${timestamp}]`, message, data ? data : '');
      break;
    case 'error':
      console.error(`[ERROR:${timestamp}]`, message, data ? data : '');
      break;
  }
  
  // In development, you could also log to a file or send to a service
}
``` 