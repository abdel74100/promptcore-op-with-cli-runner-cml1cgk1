/**
 * Configuration Package
 * Shared configuration utilities and constants
 */

import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// Export environment configuration with validation
export * from './env';

// Export other configuration utilities
export * from './eslint';
export * from './typescript';
