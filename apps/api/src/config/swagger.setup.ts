import { INestApplication } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder, SwaggerCustomOptions } from '@nestjs/swagger';

/**
 * Sets up Swagger/OpenAPI documentation for the application
 */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('E-commerce API')
    .setDescription(
      `Multi-vendor e-commerce platform API built with NestJS and Fastify.
      
## Features
- JWT-based authentication with refresh tokens
- Multi-vendor support
- Product catalog with categories
- Shopping cart management
- Order processing
- Payment integration with Stripe
- Product search with Meilisearch
- Image uploads to S3
- Email notifications
- Rate limiting and security

## Authentication
Most endpoints require authentication. Use the /auth/login endpoint to obtain a JWT token,
then click the "Authorize" button above and enter: Bearer <your-token>

## Versioning
The API uses URI versioning (e.g., /api/v1/products). The default version is v1.

## Rate Limiting
- Authentication endpoints: 5-10 requests per minute
- Standard endpoints: 100 requests per minute
- Adjust based on your subscription tier

## Pagination
List endpoints support pagination with query parameters:
- page: Page number (default: 1)
- limit: Items per page (default: 20, max: 100)

## Error Responses
All endpoints follow a consistent error response format:
\`\`\`json
{
  "statusCode": 400,
  "message": "Error message or array of validation errors",
  "error": "Bad Request",
  "timestamp": "2024-01-30T12:00:00.000Z",
  "path": "/api/v1/endpoint"
}
\`\`\`
      `,
    )
    .setVersion('1.0.0')
    .setContact(
      'API Support',
      'https://example.com/support',
      'support@example.com',
    )
    .setLicense('MIT', 'https://opensource.org/licenses/MIT')
    .addServer('http://localhost:3001', 'Local Development')
    .addServer('https://api-staging.example.com', 'Staging')
    .addServer('https://api.example.com', 'Production')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token obtained from /auth/login',
        in: 'header',
      },
      'JWT-auth',
    )
    .addApiKey(
      {
        type: 'apiKey',
        name: 'X-API-Key',
        in: 'header',
        description: 'API Key for service-to-service communication',
      },
      'API-Key',
    )
    .addTag('auth', 'Authentication and authorization endpoints')
    .addTag('users', 'User account management')
    .addTag('vendors', 'Vendor profile and store management')
    .addTag('products', 'Product catalog and management')
    .addTag('categories', 'Product category management')
    .addTag('cart', 'Shopping cart operations')
    .addTag('orders', 'Order processing and tracking')
    .addTag('payments', 'Payment processing with Stripe')
    .addTag('search', 'Product search and filtering')
    .addTag('health', 'System health checks and monitoring')
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    operationIdFactory: (controllerKey: string, methodKey: string) =>
      `${controllerKey}_${methodKey}`,
    deepScanRoutes: true,
  });

  const customOptions: SwaggerCustomOptions = {
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none',
      filter: true,
      showRequestDuration: true,
      syntaxHighlight: {
        activate: true,
        theme: 'monokai',
      },
      tryItOutEnabled: true,
      requestSnippetsEnabled: true,
      defaultModelsExpandDepth: 3,
      defaultModelExpandDepth: 3,
      displayOperationId: true,
      displayRequestDuration: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
    customSiteTitle: 'E-commerce API Documentation',
    customfavIcon: '/favicon.ico',
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .info { margin: 20px 0; }
      .swagger-ui .scheme-container { margin: 20px 0; padding: 20px; background: #fafafa; }
      .swagger-ui .info .title { font-size: 36px; }
      .swagger-ui .info .description { font-size: 14px; line-height: 1.6; }
      .swagger-ui .opblock-tag { font-size: 18px; font-weight: 600; }
      .swagger-ui .opblock { margin: 10px 0; border-radius: 4px; }
      .swagger-ui .opblock.opblock-get { border-color: #61affe; }
      .swagger-ui .opblock.opblock-post { border-color: #49cc90; }
      .swagger-ui .opblock.opblock-put { border-color: #fca130; }
      .swagger-ui .opblock.opblock-delete { border-color: #f93e3e; }
      .swagger-ui .opblock.opblock-patch { border-color: #50e3c2; }
    `,
    customJs: [
      'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.15.5/swagger-ui-bundle.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.15.5/swagger-ui-standalone-preset.min.js',
    ],
  };

  SwaggerModule.setup('api/docs', app, document, customOptions);

  // Also expose the OpenAPI JSON document
  const documentJsonPath = 'api/docs-json';
  const documentYamlPath = 'api/docs-yaml';
  
  console.log(`
📚 Swagger Documentation:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📖 Docs UI:       http://localhost:${process.env.PORT || 3001}/api/docs
📄 OpenAPI JSON:  http://localhost:${process.env.PORT || 3001}/${documentJsonPath}
📄 OpenAPI YAML:  http://localhost:${process.env.PORT || 3001}/${documentYamlPath}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  `);
}

/**
 * Configuration for Swagger in different environments
 */
export const swaggerConfig = {
  development: {
    enabled: true,
    path: 'api/docs',
  },
  staging: {
    enabled: true,
    path: 'api/docs',
  },
  production: {
    enabled: false,
    path: 'api/docs',
  },
};

/**
 * Check if Swagger should be enabled based on environment
 */
export function shouldEnableSwagger(env: string = process.env.NODE_ENV || 'development'): boolean {
  const config = swaggerConfig[env as keyof typeof swaggerConfig] || swaggerConfig.development;
  return config.enabled;
}
