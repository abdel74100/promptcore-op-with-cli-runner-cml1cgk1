# E-commerce API

NestJS API application with Fastify adapter for high-performance e-commerce platform.

## Features

- **Fastify Adapter**: High-performance HTTP server (2x faster than Express)
- **Authentication**: JWT-based auth with refresh tokens
- **Authorization**: Role-based access control (Admin, Vendor, Customer)
- **Multi-vendor Support**: Complete vendor onboarding and management
- **Product Management**: Categories, products, variants, inventory
- **Order Management**: Cart, checkout, order processing
- **Payment Integration**: Stripe Connect with separate charges and transfers
- **Search**: Meilisearch integration for fast product search
- **File Uploads**: Support for product images and vendor documents
- **API Documentation**: Swagger/OpenAPI auto-generated docs
- **Rate Limiting**: Protection against abuse
- **Validation**: Request validation with class-validator
- **Error Handling**: Global exception filters
- **Logging**: Request/response logging with interceptors
- **Health Checks**: Endpoint for monitoring

## Tech Stack

- **Framework**: NestJS 10.x
- **HTTP**: Fastify (instead of Express)
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Passport.js with JWT
- **Validation**: class-validator + class-transformer
- **Documentation**: Swagger/OpenAPI
- **Testing**: Jest

## Prerequisites

- Node.js >= 18.0.0
- pnpm >= 8.0.0
- PostgreSQL >= 14
- Redis (optional, for caching)

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Server
NODE_ENV=development
PORT=3001
API_HOST=0.0.0.0

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ecommerce

# JWT
JWT_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret
JWT_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:3002

# Rate Limiting
THROTTLE_TTL=60000
THROTTLE_LIMIT=100

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PLATFORM_FEE_PERCENT=10

# Meilisearch
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_API_KEY=your-master-key

# S3 Storage
S3_REGION=us-east-1
S3_BUCKET=ecommerce-uploads
S3_ACCESS_KEY_ID=your-access-key
S3_SECRET_ACCESS_KEY=your-secret-key

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-password
EMAIL_FROM=noreply@ecommerce.com
```

## Installation

```bash
# Install dependencies (from root)
pnpm install

# Generate Prisma client
pnpm --filter api prisma:generate

# Run migrations
pnpm --filter api prisma:migrate
```

## Running the Application

```bash
# Development mode (with hot-reload)
pnpm --filter api dev

# Production build
pnpm --filter api build

# Production mode
pnpm --filter api start
```

## API Documentation

Once running, access Swagger docs at:
- http://localhost:3001/api/docs

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password
- `POST /api/v1/auth/verify-email` - Verify email

### Users
- `GET /api/v1/users` - List users (admin)
- `GET /api/v1/users/:id` - Get user
- `PATCH /api/v1/users/:id` - Update user
- `DELETE /api/v1/users/:id` - Delete user
- `GET /api/v1/users/me` - Get current user
- `PATCH /api/v1/users/me/profile` - Update profile
- `POST /api/v1/users/me/addresses` - Add address
- `PATCH /api/v1/users/me/addresses/:id` - Update address

### Vendors
- `POST /api/v1/vendors` - Create vendor
- `GET /api/v1/vendors` - List vendors
- `GET /api/v1/vendors/:id` - Get vendor
- `PATCH /api/v1/vendors/:id` - Update vendor
- `PATCH /api/v1/vendors/:id/status` - Update status (admin)
- `POST /api/v1/vendors/:id/kyc` - Submit KYC
- `POST /api/v1/vendors/:id/documents` - Upload documents
- `POST /api/v1/vendors/:id/bank-account` - Add bank account

### Categories
- `GET /api/v1/categories` - List categories (tree)
- `GET /api/v1/categories/:id` - Get category
- `POST /api/v1/categories` - Create category
- `PATCH /api/v1/categories/:id` - Update category
- `DELETE /api/v1/categories/:id` - Delete category
- `POST /api/v1/categories/:id/move` - Move category
- `POST /api/v1/categories/reorder` - Reorder categories

### Products
- `GET /api/v1/products` - List products
- `GET /api/v1/products/:id` - Get product
- `POST /api/v1/products` - Create product (vendor)
- `PATCH /api/v1/products/:id` - Update product
- `DELETE /api/v1/products/:id` - Delete product
- `POST /api/v1/products/:id/variants` - Add variant
- `PATCH /api/v1/products/:id/variants/:variantId` - Update variant
- `DELETE /api/v1/products/:id/variants/:variantId` - Delete variant
- `POST /api/v1/products/bulk-status` - Bulk update status

### Search
- `GET /api/v1/search` - Search products
- `POST /api/v1/search/reindex` - Reindex all products (admin)

### Cart
- `GET /api/v1/cart` - Get cart
- `POST /api/v1/cart/items` - Add to cart
- `PATCH /api/v1/cart/items/:id` - Update cart item
- `DELETE /api/v1/cart/items/:id` - Remove from cart
- `DELETE /api/v1/cart` - Clear cart

### Orders
- `GET /api/v1/orders` - List orders
- `GET /api/v1/orders/:id` - Get order
- `POST /api/v1/orders` - Create order
- `PATCH /api/v1/orders/:id/status` - Update order status
- `POST /api/v1/orders/:id/cancel` - Cancel order

### Payments
- `POST /api/v1/payments/create-intent` - Create payment intent
- `POST /api/v1/payments/webhook` - Stripe webhook
- `GET /api/v1/payments/:id` - Get payment details

### Health
- `GET /api/health` - Health check

## Architecture

### Modules

- **AuthModule**: JWT authentication and authorization
- **UsersModule**: User management
- **VendorsModule**: Multi-vendor management
- **CategoriesModule**: Category hierarchy management
- **ProductsModule**: Product catalog management
- **OrdersModule**: Order processing
- **CartModule**: Shopping cart
- **PaymentsModule**: Stripe payment processing
- **SearchModule**: Meilisearch integration
- **PrismaModule**: Database access

### Guards

- **JwtAuthGuard**: Protects routes requiring authentication
- **RolesGuard**: Enforces role-based access
- **AdminGuard**: Admin-only routes
- **VendorGuard**: Vendor-only routes
- **VendorOwnerGuard**: Vendor owner verification

### Interceptors

- **TransformInterceptor**: Standardizes API responses
- **LoggingInterceptor**: Logs requests and responses

### Filters

- **HttpExceptionFilter**: Handles and formats errors

## Testing

```bash
# Unit tests
pnpm --filter api test

# E2E tests
pnpm --filter api test:e2e

# Test coverage
pnpm --filter api test:cov
```

## Docker

Build and run with Docker:

```bash
# Build image
docker build -t ecommerce-api -f apps/api/Dockerfile .

# Run container
docker run -p 3001:3001 --env-file apps/api/.env ecommerce-api
```

## Performance Optimizations

- **Fastify**: 2x faster than Express
- **Connection Pooling**: Optimized Prisma connection pool
- **Compression**: gzip/brotli compression enabled
- **Caching**: Response caching for frequently accessed data
- **Rate Limiting**: Prevents API abuse
- **Query Optimization**: Efficient database queries with indexes

## Security Features

- **Helmet**: Security headers
- **CORS**: Configurable cross-origin policies
- **Rate Limiting**: DDoS protection
- **Input Validation**: Request validation
- **SQL Injection**: Protected by Prisma
- **XSS Protection**: Sanitized inputs
- **JWT**: Secure token-based auth
- **Password Hashing**: bcrypt with salt

## Monitoring

- Health check endpoint for uptime monitoring
- Request/response logging
- Error tracking
- Performance metrics

## Development

### Adding a New Module

```bash
cd apps/api
nest g module features/my-feature
nest g controller features/my-feature
nest g service features/my-feature
```

### Database Migrations

```bash
# Create migration
pnpm --filter api prisma migrate dev --name my-migration

# Apply migrations
pnpm --filter api prisma migrate deploy

# Reset database (dev only)
pnpm --filter api prisma migrate reset
```

## Project Structure

```
apps/api/
├── src/
│   ├── auth/              # Authentication & authorization
│   ├── users/             # User management
│   ├── vendors/           # Vendor management
│   ├── categories/        # Category management
│   ├── products/          # Product catalog
│   ├── orders/            # Order processing
│   ├── cart/              # Shopping cart
│   ├── payments/          # Payment processing
│   ├── search/            # Search integration
│   ├── prisma/            # Database module
│   ├── health/            # Health checks
│   ├── common/            # Shared utilities
│   │   ├── dto/          # Common DTOs
│   │   ├── filters/      # Exception filters
│   │   └── interceptors/ # Interceptors
│   ├── app.module.ts      # Root module
│   └── main.ts            # Application entry
├── prisma/                # Prisma schema & migrations
├── test/                  # E2E tests
├── Dockerfile             # Docker configuration
├── nest-cli.json          # NestJS CLI config
└── package.json           # Dependencies

```

## License

MIT
