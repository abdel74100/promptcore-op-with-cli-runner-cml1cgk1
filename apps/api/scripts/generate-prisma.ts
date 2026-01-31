#!/usr/bin/env ts-node

import { execSync } from 'child_process';
import * as path from 'path';

/**
 * Generate Prisma Client from shared database package
 * This script ensures the Prisma client is generated before the app starts
 */
async function generatePrismaClient() {
  console.log('🔄 Generating Prisma Client from shared database package...');

  try {
    const databasePackagePath = path.resolve(__dirname, '../../../packages/database');
    
    // Change to database package directory and generate client
    process.chdir(databasePackagePath);
    
    execSync('npx prisma generate', {
      stdio: 'inherit',
      env: {
        ...process.env,
        DATABASE_URL: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/db',
      },
    });

    console.log('✅ Prisma Client generated successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to generate Prisma Client:', error);
    process.exit(1);
  }
}

generatePrismaClient();
