#!/usr/bin/env node

/**
 * Bundle analysis script
 * 
 * This script runs a build with bundle analysis and saves the results to a report file.
 * It can be used in CI/CD pipelines to track bundle size changes over time.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Create reports directory if it doesn't exist
const reportsDir = path.join(__dirname, '../.bundle-reports');
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

// Generate timestamp for the report
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const reportPath = path.join(reportsDir, `bundle-report-${timestamp}.txt`);

console.log('Running bundle analysis...');

try {
  // Set environment variables for the build
  process.env.ANALYZE = 'true';
  process.env.OPEN_ANALYZER = 'false'; // Don't open in browser
  
  // Run the Next.js build with bundle analysis
  const buildOutput = execSync('next build', {
    cwd: path.join(__dirname, '..'),
    encoding: 'utf8',
    env: { ...process.env }
  });
  
  // Get stats from the .next directory
  const clientStats = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../.next/analyze/client.json'), 'utf8')
  );
  
  const serverStats = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../.next/analyze/server.json'), 'utf8')
  );
  
  // Generate a summary report
  const report = `
Bundle Analysis Report (${timestamp})
====================================

Client Bundle Stats
------------------
Total Size: ${formatBytes(calculateTotalSize(clientStats))}
Total Chunks: ${clientStats.assets.length}

Top 10 Largest Client Chunks:
${clientStats.assets
  .sort((a, b) => b.size - a.size)
  .slice(0, 10)
  .map((asset, i) => `${i + 1}. ${asset.name}: ${formatBytes(asset.size)}`)
  .join('\n')}

Server Bundle Stats
------------------
Total Size: ${formatBytes(calculateTotalSize(serverStats))}
Total Chunks: ${serverStats.assets.length}

Build Output:
------------
${buildOutput}
  `;
  
  // Write the report
  fs.writeFileSync(reportPath, report);
  
  console.log(`Bundle analysis completed successfully!`);
  console.log(`Report saved to: ${reportPath}`);
  console.log(`\nSummary:`);
  console.log(`- Client bundle size: ${formatBytes(calculateTotalSize(clientStats))}`);
  console.log(`- Server bundle size: ${formatBytes(calculateTotalSize(serverStats))}`);
  
} catch (error) {
  console.error('Error running bundle analysis:', error.message);
  process.exit(1);
}

/**
 * Calculate the total size of all assets
 */
function calculateTotalSize(stats) {
  return stats.assets.reduce((total, asset) => total + asset.size, 0);
}

/**
 * Format bytes to a human-readable format
 */
function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
} 