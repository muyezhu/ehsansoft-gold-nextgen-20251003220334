#!/usr/bin/env node

/**
 * This script starts the Next.js development server with increased memory allocation
 * to prevent "Array buffer allocation failed" errors during compilation.
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Set memory limit to 8GB to prevent JavaScript heap out of memory errors
process.env.NODE_OPTIONS = '--max-old-space-size=8192';

// Find the next bin path
const nextBinPath = path.join(__dirname, 'node_modules', '.bin', 'next');

// Clear the Next.js cache directory before starting
try {
  console.log('Clearing Next.js cache...');
  const cachePath = path.join(__dirname, '.next', 'cache');
  if (fs.existsSync(cachePath)) {
    // Use native fs methods instead of rimraf
    const deleteFolderRecursive = function(path) {
      if (fs.existsSync(path)) {
        fs.readdirSync(path).forEach((file) => {
          const curPath = path + "/" + file;
          if (fs.lstatSync(curPath).isDirectory()) {
            // Recursive call for directories
            deleteFolderRecursive(curPath);
          } else {
            // Delete file
            fs.unlinkSync(curPath);
          }
        });
        fs.rmdirSync(path);
      }
    };
    
    deleteFolderRecursive(cachePath);
    console.log('Cache cleared successfully.');
  } else {
    console.log('No cache directory found.');
  }
} catch (err) {
  console.warn('Failed to clear cache:', err.message);
}

// On Windows, we need to use the .cmd version
const isWindows = process.platform === 'win32';
const nextCmd = isWindows ? 'next.cmd' : 'next';
const nextPath = path.join(__dirname, 'node_modules', '.bin', nextCmd);

// Run next with increased memory limit
const nextDev = spawn(
  isWindows ? nextPath : process.execPath,
  isWindows ? ['dev'] : [
    '--max-old-space-size=8192',
    nextPath,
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
  process.exit(1);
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