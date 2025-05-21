#!/usr/bin/env node

/**
 * Script to consolidate the Next.js project structure by moving files from src/ to app/
 * and updating import paths.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

// Get the directory name of the current module (ES Module equivalent of __dirname)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT_DIR, 'src');
const APP_DIR = path.join(ROOT_DIR, 'app');

// Define directories to migrate from src/ to top level
const DIRECTORIES_TO_MOVE = [
  'components',
  'hooks',
  'lib',
  'utils',
  'contexts',
  'types',
  'middleware'
];

// Check if src directory exists
if (!fs.existsSync(SRC_DIR)) {
  console.error('src directory does not exist');
  process.exit(1);
}

// Create directories at root level if they don't exist
DIRECTORIES_TO_MOVE.forEach(dir => {
  const targetDir = path.join(ROOT_DIR, dir);
  if (!fs.existsSync(targetDir)) {
    console.log(`Creating directory: ${dir}`);
    fs.mkdirSync(targetDir, { recursive: true });
  }
});

// Function to copy files recursively
function copyRecursive(src, dest) {
  if (fs.lstatSync(src).isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    
    const entries = fs.readdirSync(src);
    
    for (const entry of entries) {
      const srcPath = path.join(src, entry);
      const destPath = path.join(dest, entry);
      copyRecursive(srcPath, destPath);
    }
  } else {
    // Check if the destination file already exists
    if (fs.existsSync(dest)) {
      const srcContent = fs.readFileSync(src, 'utf8');
      const destContent = fs.readFileSync(dest, 'utf8');
      
      // If files are different, backup the destination file before overwriting
      if (srcContent !== destContent) {
        const backupPath = `${dest}.bak`;
        console.log(`Files differ, creating backup: ${backupPath}`);
        fs.copyFileSync(dest, backupPath);
      }
    }
    
    // Copy the file
    fs.copyFileSync(src, dest);
    console.log(`Copied: ${src} -> ${dest}`);
  }
}

// Move directories from src to root
DIRECTORIES_TO_MOVE.forEach(dir => {
  const srcDir = path.join(SRC_DIR, dir);
  const destDir = path.join(ROOT_DIR, dir);
  
  if (fs.existsSync(srcDir)) {
    console.log(`Moving ${dir} from src/ to root directory...`);
    copyRecursive(srcDir, destDir);
  }
});

// Move files from src/app to app
const srcAppDir = path.join(SRC_DIR, 'app');
if (fs.existsSync(srcAppDir)) {
  console.log('Moving files from src/app to app directory...');
  
  // Get all entries in the src/app directory
  const entries = fs.readdirSync(srcAppDir);
  
  for (const entry of entries) {
    const srcPath = path.join(srcAppDir, entry);
    const destPath = path.join(APP_DIR, entry);
    
    if (fs.existsSync(destPath)) {
      console.log(`Destination exists, merging: ${entry}`);
      // If directory exists in both places, merge them
      if (fs.lstatSync(srcPath).isDirectory() && fs.lstatSync(destPath).isDirectory()) {
        copyRecursive(srcPath, destPath);
      } else {
        const backupPath = `${destPath}.bak`;
        console.log(`Creating backup before overwrite: ${backupPath}`);
        fs.copyFileSync(destPath, backupPath);
        fs.copyFileSync(srcPath, destPath);
      }
    } else {
      // If doesn't exist, just copy
      copyRecursive(srcPath, destPath);
    }
  }
}

// Clean up the src directory (commented out for safety - uncomment after testing)
// console.log('Removing src directory...');
// fs.rmSync(SRC_DIR, { recursive: true, force: true });

console.log('Migration completed!');
console.log('Please review the changes and then update import paths in your codebase.');
console.log('You may need to run:');
console.log('  1. pnpm lint --fix (to fix import paths)');
console.log('  2. pnpm build (to verify everything works)');
console.log('  3. Delete the src directory manually after verifying'); 