import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  env: process.env.NODE_ENV || 'development',
  name: process.env.APP_NAME || 'Orient Privé Worker',
  version: process.env.APP_VERSION || '1.0.0',
  
  // Worker settings
  concurrency: parseInt(process.env.WORKER_CONCURRENCY || '5', 10),
  
  // Logging
  logLevel: process.env.LOG_LEVEL || 'info',
  
  // Health check
  healthCheckInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '60000', 10),
}));
