import { registerAs } from '@nestjs/config';

export default registerAs('swagger', () => ({
  enabled: process.env.SWAGGER_ENABLED !== 'false',
  path: process.env.SWAGGER_PATH || 'api/docs',
  title: process.env.SWAGGER_TITLE || 'E-commerce API',
  description: process.env.SWAGGER_DESCRIPTION || 'Multi-vendor e-commerce platform API with Fastify',
  version: process.env.SWAGGER_VERSION || '1.0',
  contactName: process.env.SWAGGER_CONTACT_NAME || 'API Support',
  contactEmail: process.env.SWAGGER_CONTACT_EMAIL || 'support@example.com',
  contactUrl: process.env.SWAGGER_CONTACT_URL || 'https://example.com/support',
  licenseName: process.env.SWAGGER_LICENSE_NAME || 'MIT',
  licenseUrl: process.env.SWAGGER_LICENSE_URL || 'https://opensource.org/licenses/MIT',
  servers: process.env.SWAGGER_SERVERS?.split(',') || ['http://localhost:3001'],
  termsOfService: process.env.SWAGGER_TERMS_URL || 'https://example.com/terms',
}));
