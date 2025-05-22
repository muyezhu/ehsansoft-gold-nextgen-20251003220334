#!/usr/bin/env node

/**
 * This script starts the Next.js development server with increased memory allocation
 * and proper cross-platform support. It also cleans the Next.js cache before starting
 * to avoid cache-related issues during development.
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Set memory limit to prevent JavaScript heap out of memory errors
process.env.NODE_OPTIONS = '--max-old-space-size=8192';

// Platform detection for proper binary path
const isWindows = process.platform === 'win32';
const nextBinDir = path.join(__dirname, 'node_modules', '.bin');
const nextBinPath = path.join(nextBinDir, isWindows ? 'next.cmd' : 'next');

// Clear Next.js and Turbo caches before starting
console.log('Clearing Next.js and Turbo caches...');
const nextCachePath = path.join(__dirname, '.next', 'cache');
const turboCachePath = path.join(__dirname, '..', '..', '.turbo', 'cache');

// Helper function to recursively delete a directory
function deleteFolderRecursive(dirPath) {
  if (fs.existsSync(dirPath)) {
    fs.readdirSync(dirPath).forEach((file) => {
      const curPath = path.join(dirPath, file);
      if (fs.lstatSync(curPath).isDirectory()) {
        // Recursive call
        deleteFolderRecursive(curPath);
      } else {
        // Delete file
        try {
          fs.unlinkSync(curPath);
        } catch (err) {
          console.error(`Error deleting file ${curPath}:`, err.message);
        }
      }
    });
    
    // Delete the empty directory
    try {
      fs.rmdirSync(dirPath);
    } catch (err) {
      console.error(`Error deleting directory ${dirPath}:`, err.message);
    }
  }
}

// Clean cache helper with better error handling
function cleanCache(cachePath, cacheType) {
  try {
    if (fs.existsSync(cachePath)) {
      deleteFolderRecursive(cachePath);
      console.log(`${cacheType} cache cleared successfully.`);
    } else {
      console.log(`No ${cacheType} cache directory found, skipping.`);
    }
    return true;
  } catch (err) {
    console.error(`Error clearing ${cacheType} cache:`, err.message);
    console.log(`Continuing with existing ${cacheType} cache...`);
    return false;
  }
}

// Clean Next.js cache
cleanCache(nextCachePath, 'Next.js');

// Clean Turbo cache
cleanCache(turboCachePath, 'Turbo');

// Check if next binary exists
if (!fs.existsSync(nextBinPath)) {
  console.error(`Next.js binary not found at: ${nextBinPath}`);
  
  // Try alternative path with yarn/pnpm structure
  const altNextBinPath = path.join(__dirname, '..', '..', 'node_modules', '.bin', isWindows ? 'next.cmd' : 'next');
  
  if (fs.existsSync(altNextBinPath)) {
    console.log(`Found Next.js binary at alternative path: ${altNextBinPath}`);
    nextBinPath = altNextBinPath;
  } else {
    console.error('Make sure Next.js is installed correctly.');
    process.exit(1);
  }
}

console.log('Starting Next.js development server...');
console.log(`Using binary: ${nextBinPath}`);

// Start the Next.js dev server
const nextProcess = spawn(nextBinPath, ['dev'], {
  stdio: 'inherit',
  shell: isWindows, // Use shell on Windows to handle .cmd files
  env: {
    ...process.env,
    FORCE_COLOR: '1' // Force colored output
  }
});

// Handle process events
nextProcess.on('error', (err) => {
  console.error('Failed to start Next.js dev server:', err);
  tryFallbackMethod();
});

nextProcess.on('close', (code) => {
  if (code !== 0) {
    console.error(`Next.js dev server exited with code ${code}`);
    tryFallbackMethod();
  }
});

// Fallback method function for reusability
function tryFallbackMethod() {
  console.log('Attempting to start with direct node command...');
  
  // Try multiple possible paths for the Next.js script
  const possiblePaths = [
    path.join(__dirname, 'node_modules', 'next', 'dist', 'bin', 'next'),
    path.join(__dirname, 'node_modules', 'next', 'dist', 'cli', 'next.js'),
    path.join(__dirname, '..', '..', 'node_modules', 'next', 'dist', 'bin', 'next'),
    path.join(__dirname, '..', '..', 'node_modules', 'next', 'dist', 'cli', 'next.js'),
  ];
  
  let scriptFound = false;
  
  for (const scriptPath of possiblePaths) {
    if (fs.existsSync(scriptPath)) {
      console.log(`Found Next.js script at: ${scriptPath}`);
      scriptFound = true;
      
      const fallbackProcess = spawn('node', [scriptPath, 'dev'], {
        stdio: 'inherit',
        shell: isWindows,
        env: {
          ...process.env,
          FORCE_COLOR: '1'
        }
      });
      
      fallbackProcess.on('close', (fallbackCode) => {
        process.exit(fallbackCode || 0);
      });
      
      break;
    }
  }
  
  if (!scriptFound) {
    console.error('Next.js script not found. Please check your Next.js installation.');
    console.log('Attempting to run npx next dev as a last resort...');
    
    const npxProcess = spawn(isWindows ? 'npx.cmd' : 'npx', ['next', 'dev'], {
      stdio: 'inherit',
      shell: isWindows,
      env: {
        ...process.env,
        FORCE_COLOR: '1'
      }
    });
    
    npxProcess.on('close', (npxCode) => {
      process.exit(npxCode || 0);
    });
  }
}