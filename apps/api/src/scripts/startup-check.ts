import { Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

const logger = new Logger('StartupCheck');

interface HealthCheck {
  name: string;
  status: 'ok' | 'warning' | 'error';
  message: string;
}

async function checkDatabase(): Promise<HealthCheck> {
  try {
    const prisma = new PrismaClient();
    await prisma.$connect();
    await prisma.$disconnect();
    
    return {
      name: 'Database',
      status: 'ok',
      message: 'Connected successfully',
    };
  } catch (error) {
    return {
      name: 'Database',
      status: 'error',
      message: `Connection failed: ${error.message}`,
    };
  }
}

function checkEnvironmentVariables(): HealthCheck {
  const required = [
    'DATABASE_URL',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
  ];
  
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    return {
      name: 'Environment Variables',
      status: 'error',
      message: `Missing required variables: ${missing.join(', ')}`,
    };
  }
  
  const optional = [
    'STRIPE_SECRET_KEY',
    'AWS_ACCESS_KEY_ID',
    'MEILISEARCH_HOST',
    'SMTP_HOST',
  ];
  
  const missingOptional = optional.filter(key => !process.env[key]);
  
  if (missingOptional.length > 0) {
    return {
      name: 'Environment Variables',
      status: 'warning',
      message: `Optional variables missing (fallback mode enabled): ${missingOptional.join(', ')}`,
    };
  }
  
  return {
    name: 'Environment Variables',
    status: 'ok',
    message: 'All required variables are set',
  };
}

function checkNodeVersion(): HealthCheck {
  const version = process.version;
  const major = parseInt(version.split('.')[0].substring(1));
  
  if (major < 18) {
    return {
      name: 'Node.js Version',
      status: 'error',
      message: `Node.js 18+ required, found ${version}`,
    };
  }
  
  return {
    name: 'Node.js Version',
    status: 'ok',
    message: `Running ${version}`,
  };
}

async function runStartupChecks(): Promise<void> {
  logger.log('Running startup checks...\n');
  
  const checks: HealthCheck[] = [
    checkNodeVersion(),
    checkEnvironmentVariables(),
    await checkDatabase(),
  ];
  
  let hasError = false;
  let hasWarning = false;
  
  checks.forEach(check => {
    const emoji = check.status === 'ok' ? '✅' : check.status === 'warning' ? '⚠️' : '❌';
    const color = check.status === 'ok' ? '\x1b[32m' : check.status === 'warning' ? '\x1b[33m' : '\x1b[31m';
    const reset = '\x1b[0m';
    
    logger.log(`${emoji} ${color}${check.name}${reset}: ${check.message}`);
    
    if (check.status === 'error') hasError = true;
    if (check.status === 'warning') hasWarning = true;
  });
  
  logger.log('');
  
  if (hasError) {
    logger.error('❌ Startup checks failed. Please fix the errors above.');
    process.exit(1);
  }
  
  if (hasWarning) {
    logger.warn('⚠️  Some services will run in fallback mode. Check warnings above.');
  } else {
    logger.log('✅ All checks passed successfully!');
  }
  
  logger.log('');
}

if (require.main === module) {
  runStartupChecks().catch(error => {
    logger.error('Startup check failed:', error);
    process.exit(1);
  });
}

export default runStartupChecks;
