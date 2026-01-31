import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
  url: process.env.DATABASE_URL,
  logQueries: process.env.DATABASE_LOG_QUERIES === 'true',
  poolSize: parseInt(process.env.DATABASE_POOL_SIZE || '10', 10),
}));
