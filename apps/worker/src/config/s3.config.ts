import { registerAs } from '@nestjs/config';

export default registerAs('s3', () => ({
  // AWS S3 configuration
  region: process.env.AWS_REGION || 'us-east-1',
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  bucket: process.env.S3_BUCKET || 'orientprive-uploads',
  
  // CloudFront CDN
  cdnUrl: process.env.CLOUDFRONT_URL,
  
  // Upload settings
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // 10MB
  allowedMimeTypes: process.env.ALLOWED_MIME_TYPES?.split(',') || [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
  ],
  
  // Fallback settings (for local development)
  fallbackPath: process.env.S3_FALLBACK_PATH || './uploads',
}));
