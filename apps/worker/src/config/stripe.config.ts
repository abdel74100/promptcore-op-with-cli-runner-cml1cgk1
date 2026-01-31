import { registerAs } from '@nestjs/config';

export default registerAs('stripe', () => ({
  secretKey: process.env.STRIPE_SECRET_KEY,
  webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  
  // Connect settings
  connectClientId: process.env.STRIPE_CONNECT_CLIENT_ID,
  
  // Platform settings
  platformFeePercent: parseFloat(process.env.STRIPE_PLATFORM_FEE_PERCENT || '10'),
  
  // API version
  apiVersion: '2023-10-16' as const,
}));
