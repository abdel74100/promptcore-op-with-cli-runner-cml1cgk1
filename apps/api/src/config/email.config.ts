import { registerAs } from '@nestjs/config';

export default registerAs('email', () => ({
  from: process.env.EMAIL_FROM || 'noreply@ecommerce.com',
  fromName: process.env.EMAIL_FROM_NAME || 'E-commerce Platform',
  
  // SMTP Configuration (if using SMTP)
  smtpHost: process.env.SMTP_HOST,
  smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
  smtpUser: process.env.SMTP_USER,
  smtpPassword: process.env.SMTP_PASSWORD,
  smtpSecure: process.env.SMTP_SECURE === 'true',
  
  // AWS SES Configuration (if using SES)
  sesRegion: process.env.AWS_SES_REGION,
  sesAccessKeyId: process.env.AWS_SES_ACCESS_KEY_ID,
  sesSecretAccessKey: process.env.AWS_SES_SECRET_ACCESS_KEY,
  
  // Templates
  templatesDir: process.env.EMAIL_TEMPLATES_DIR || './templates/emails',
}));
