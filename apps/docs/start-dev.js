#!/usr/bin/env node

/**
 * This script starts the Next.js development server with increased memory allocation
 * to prevent "Array buffer allocation failed" errors during compilation.
 */

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { existsSync, readdirSync, statSync } from 'fs';

// Get the directory name of the current module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Set memory limit to 8GB to prevent JavaScript heap out of memory errors
process.env.NODE_OPTIONS = process.env.NODE_OPTIONS || '--max-old-space-size=8192';

// Ensure Next.js is installed
const packageJsonPath = path.join(__dirname, 'package.json');
if (!existsSync(packageJsonPath)) {
  console.error('package.json not found');
  process.exit(1);
}

// Start Next.js directly using node to avoid path issues
const nextjsPath = path.join(__dirname, 'node_modules', 'next');
let nextBinPath = path.join(nextjsPath, 'dist', 'bin', 'next');

// Check if Next.js binary exists
if (!existsSync(nextBinPath)) {
  console.error(`Next.js binary not found at ${nextBinPath}`);
  // Try to find Next.js in the monorepo node_modules
  const monorepoNextBasePath = path.join(__dirname, '..', '..', 'node_modules', '.pnpm');
  console.log(`Trying to find Next.js in monorepo: ${monorepoNextBasePath}`);
  
  // Find next package directory manually instead of using glob
  let foundNextPath = null;
  
  try {
    if (existsSync(monorepoNextBasePath)) {
      const entries = readdirSync(monorepoNextBasePath);
      for (const entry of entries) {
        if (entry.startsWith('next@')) {
          const potentialPath = path.join(monorepoNextBasePath, entry, 'node_modules', 'next', 'dist', 'bin', 'next');
          if (existsSync(potentialPath)) {
            foundNextPath = potentialPath;
            break;
          }
        }
      }
    }
  } catch (err) {
    console.error('Error searching for Next.js binary:', err);
  }
  
  if (foundNextPath) {
    console.log(`Found Next.js at: ${foundNextPath}`);
    nextBinPath = foundNextPath;
  } else {
    console.error('Could not find Next.js binary. Please ensure Next.js is installed.');
    process.exit(1);
  }
}

const nextProcess = spawn('node', [nextBinPath, 'dev', '--port', '3001'], {
  stdio: 'inherit',
  env: process.env,
  shell: true
});

nextProcess.on('error', (err) => {
  console.error('Failed to start Next.js dev server:', err);
  process.exit(1);
});

nextProcess.on('close', (code) => {
  process.exit(code);
});