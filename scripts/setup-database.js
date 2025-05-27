#!/usr/bin/env node

/**
 * Database setup script for MelliGold NextGen
 * 
 * This script helps with:
 * 1. Creating necessary database extensions
 * 2. Running Prisma migrations
 * 3. Seeding the database with initial data
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import readline from 'readline';

const execAsync = promisify(exec);
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (query) => new Promise((resolve) => rl.question(query, resolve));

async function checkDotEnv() {
  // Check if .env file exists in root directory
  if (!fs.existsSync('.env')) {
    console.log('⚠️ No .env file found in project root');
    
    const createEnv = await question('Would you like to create a .env file with default settings? (y/n) ');
    
    if (createEnv.toLowerCase() === 'y') {
      try {
        const sampleEnv = `# Database
DATABASE_URL=postgresql://postgres:102030@localhost:5432/gold-nextgen?schema=public

# Environment
ENVIRONMENT=dev

# Add other environment variables as needed
`;
        
        fs.writeFileSync('.env', sampleEnv);
        console.log('✅ Created .env file with default settings');
      } catch (error) {
        console.error('❌ Failed to create .env file:', error.message);
        process.exit(1);
      }
    } else {
      console.log('Please create a .env file with at least the DATABASE_URL variable before continuing.');
      process.exit(1);
    }
  }
}

async function checkPostgresConnection() {
  try {
    console.log('🔍 Checking PostgreSQL connection...');
    
    // Run prisma db command to check connection
    await execAsync('npx prisma db pull --force');
    
    console.log('✅ Successfully connected to PostgreSQL');
  } catch (error) {
    console.error('❌ Failed to connect to PostgreSQL:', error.message);
    console.log('Please make sure PostgreSQL is running and the DATABASE_URL in .env is correct');
    process.exit(1);
  }
}

async function runMigrations() {
  try {
    console.log('🔄 Running Prisma migrations...');
    
    // Run prisma migrate command
    await execAsync('npx prisma migrate dev --name initial');
    
    console.log('✅ Successfully ran migrations');
  } catch (error) {
    console.error('❌ Failed to run migrations:', error.message);
    
    // If it fails because the database doesn't exist, offer to create it
    if (error.message.includes('does not exist')) {
      const createDb = await question('Would you like to create the database? (y/n) ');
      
      if (createDb.toLowerCase() === 'y') {
        // Extract the database name from the error message or .env file
        // This is a simplified version, you might need to parse DATABASE_URL
        const dbUrl = fs.readFileSync('.env', 'utf8')
          .split('\n')
          .find(line => line.startsWith('DATABASE_URL='))
          ?.split('=')[1];
        
        const dbName = dbUrl?.split('/').pop()?.split('?')[0];
        
        if (dbName) {
          try {
            // Create the database
            await execAsync(`psql -c "CREATE DATABASE \\"${dbName}\\";" postgres`);
            console.log(`✅ Created database ${dbName}`);
            
            // Try running migrations again
            await execAsync('npx prisma migrate dev --name initial');
            console.log('✅ Successfully ran migrations');
          } catch (createError) {
            console.error('❌ Failed to create database:', createError.message);
            process.exit(1);
          }
        } else {
          console.error('❌ Could not determine database name from DATABASE_URL');
          process.exit(1);
        }
      } else {
        process.exit(1);
      }
    } else {
      process.exit(1);
    }
  }
}

async function seedDatabase() {
  try {
    console.log('🌱 Seeding database...');
    
    // Run prisma db seed command
    await execAsync('npx prisma db seed');
    
    console.log('✅ Successfully seeded database');
  } catch (error) {
    console.error('❌ Failed to seed database:', error.message);
    process.exit(1);
  }
}

async function main() {
  console.log('🚀 Starting database setup for MelliGold NextGen');
  
  await checkDotEnv();
  await checkPostgresConnection();
  await runMigrations();
  await seedDatabase();
  
  console.log('✅ Database setup complete!');
  console.log('\nYou can now:');
  console.log('- Run "npx prisma studio" to explore your database');
  console.log('- Run "npm run dev" to start the development server');
  
  rl.close();
}

main().catch(error => {
  console.error('❌ Database setup failed:', error.message);
  process.exit(1);
}); 