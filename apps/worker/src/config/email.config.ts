import { registerAs } from '@nestjs/config';

export default registerAs('email', () => ({
  // AWS SES configuration
  region: process.env.AWS_REGION || 'us-east-1',
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  
  // Email settings
  from: process.env.EMAIL_FROM || 'noreply@orientprive.com',
  fromName: process.env.EMAIL_FROM_NAME || 'Orient Privé',
  replyTo: process.env.EMAIL_REPLY_TO || 'support@orientprive.com',
  
  // Fallback settings (for local development)
  fallbackPath: process.env.EMAIL_FALLBACK_PATH || './.fallback/emails',
}));
