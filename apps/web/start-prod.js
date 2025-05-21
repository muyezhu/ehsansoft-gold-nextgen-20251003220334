const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const rimraf = require('rimraf');

// Set memory limit to 8GB to prevent JavaScript heap out of memory errors
process.env.NODE_OPTIONS = '--max-old-space-size=8192';

// Find the next bin path
const isWindows = process.platform === 'win32';
const nextCmd = isWindows ? 'next.cmd' : 'next';
const nextPath = path.join(__dirname, 'node_modules', '.bin', nextCmd);

// Clear the .next directory before building
try {
  console.log('Clearing Next.js build files...');
  const nextDir = path.join(__dirname, '.next');
  if (fs.existsSync(nextDir)) {
    rimraf.sync(nextDir);
    console.log('Next.js build directory cleared successfully.');
  }
} catch (err) {
  console.warn('Failed to clear Next.js build directory:', err.message);
}

// Build the application
console.log('Building the application...');
try {
  execSync(`${nextPath} build`, {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_OPTIONS: '--max-old-space-size=8192',
    },
    shell: isWindows,
  });
  console.log('Build completed successfully.');
} catch (err) {
  console.error('Build failed:', err);
  process.exit(1);
}

// Start the application in production mode
console.log('Starting the application in production mode...');
const nextStart = spawn(
  isWindows ? nextPath : process.execPath,
  isWindows ? ['start'] : [
    '--max-old-space-size=8192',
    nextPath,
    'start',
  ],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_OPTIONS: '--max-old-space-size=8192',
      NODE_ENV: 'production',
    },
    shell: isWindows,
  }
);

nextStart.on('error', (err) => {
  console.error('Failed to start production server:', err);
  process.exit(1);
});

nextStart.on('close', (code) => {
  process.exit(code);
});

// Handle SIGINT and SIGTERM signals
process.on('SIGINT', () => {
  nextStart.kill('SIGINT');
});

process.on('SIGTERM', () => {
  nextStart.kill('SIGTERM');
}); 