# Auth Module

Complete authentication service implementation with bcrypt password hashing, JWT tokens, and comprehensive security features.

## Features

### 🔐 Password Security
- **bcrypt hashing** with 10 salt rounds
- Strong password validation (uppercase, lowercase, number, special character)
- Secure password reset flow with hashed tokens
- Password comparison using bcrypt.compare()

### 🎫 Authentication
- JWT access tokens (configurable expiration, default 15m)
- Refresh tokens (configurable expiration, default 7d)
- Token refresh mechanism
- Secure logout with token revocation

### 👤 User Management
- User registration with email verification
- Login with email/password
- Account status checks (active, suspended, inactive)
- Email verification flow
- Password reset flow
- User profile management

### 🛡️ Security Features
- Email normalization (lowercase, trimmed)
- Rate limiting support via @nestjs/throttler
- JWT strategy with Passport
- Refresh token strategy
- Role-based access control (RBAC)
- Guards for authentication and authorization

## Implementation Details

### Password Hashing

The service uses bcrypt for secure password hashing:

```typescript
// Hash password during registration
private async hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, this.saltRounds); // saltRounds = 10
}

// Verify password during login
private async verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}
```

### Token Generation

JWT tokens are generated with user information:

```typescript
private async generateTokens(user: User): Promise<{ accessToken: string; refreshToken: string }> {
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
  };

  const accessToken = this.jwtService.sign(payload, {
    secret: this.configService.get<string>('JWT_SECRET'),
    expiresIn: this.configService.get<string>('JWT_EXPIRES_IN') || '15m',
  });

  const refreshToken = this.jwtService.sign(payload, {
    secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
    expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d',
  });

  return { accessToken, refreshToken };
}
```

## API Endpoints

### POST /auth/register
Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "Password123!",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890",
  "role": "CUSTOMER"
}
```

**Response:**
```json
{
  "user": {
    "id": "user_123",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "CUSTOMER",
    "status": "PENDING_VERIFICATION"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

### POST /auth/login
Login with email and password.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "Password123!"
}
```

**Response:**
```json
{
  "user": {
    "id": "user_123",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "CUSTOMER"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

### POST /auth/refresh
Refresh access token using refresh token.

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

### POST /auth/logout
Logout and revoke tokens (requires authentication).

**Headers:**
```
Authorization: Bearer <accessToken>
```

**Request Body (Optional):**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response:**
```json
{
  "message": "Logged out successfully"
}
```

### GET /auth/me
Get current authenticated user profile (requires authentication).

**Headers:**
```
Authorization: Bearer <accessToken>
```

**Response:**
```json
{
  "id": "user_123",
  "email": "user@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "role": "CUSTOMER",
  "status": "ACTIVE",
  "emailVerified": true,
  "profile": {
    "avatar": null,
    "bio": null,
    "newsletter": true,
    "notifications": true
  }
}
```

### POST /auth/forgot-password
Request password reset email.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "message": "If an account exists with this email, a password reset link has been sent."
}
```

### POST /auth/reset-password
Reset password using reset token.

**Request Body:**
```json
{
  "token": "reset_token_here",
  "password": "NewPassword123!"
}
```

**Response:**
```json
{
  "message": "Password has been reset successfully"
}
```

### POST /auth/verify-email
Verify email address using verification token.

**Request Body:**
```json
{
  "token": "verification_token_here"
}
```

**Response:**
```json
{
  "message": "Email verified successfully"
}
```

## Guards

### JwtAuthGuard
Protects routes requiring authentication.

```typescript
@UseGuards(JwtAuthGuard)
@Get('profile')
getProfile(@Request() req) {
  return req.user;
}
```

### RolesGuard
Protects routes requiring specific roles.

```typescript
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Get('admin')
adminOnly() {
  return 'Admin access';
}
```

### CustomerGuard, VendorGuard, AdminGuard
Convenience guards for specific roles.

```typescript
@UseGuards(JwtAuthGuard, VendorGuard)
@Get('vendor')
vendorOnly() {
  return 'Vendor access';
}
```

## Decorators

### @CurrentUser()
Extract current user from request.

```typescript
@Get('me')
@UseGuards(JwtAuthGuard)
getMe(@CurrentUser() user: User) {
  return user;
}
```

### @Roles()
Specify required roles for a route.

```typescript
@Roles(UserRole.ADMIN, UserRole.VENDOR)
@Get('restricted')
restrictedAccess() {
  return 'Access granted';
}
```

### @Public()
Mark route as public (bypass JWT auth).

```typescript
@Public()
@Get('public')
publicRoute() {
  return 'Public access';
}
```

## Environment Variables

Required configuration in `.env`:

```env
# JWT Configuration
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your-refresh-secret-key-change-in-production
JWT_REFRESH_EXPIRES_IN=7d

# Email Configuration (for verification and password reset)
FALLBACK_EMAIL_DIR=./.fallback/emails
```

## Testing

The service includes comprehensive unit tests covering:

- ✅ User registration with password hashing
- ✅ Login with password verification
- ✅ Token generation and refresh
- ✅ Logout and token revocation
- ✅ Password reset flow
- ✅ Email verification flow
- ✅ Account status validation
- ✅ Error handling

Run tests:
```bash
pnpm test auth.service.spec.ts
```

## Security Best Practices

1. **Password Hashing**: Uses bcrypt with 10 salt rounds
2. **Password Policy**: Strong password requirements enforced
3. **Token Expiration**: Short-lived access tokens, longer refresh tokens
4. **Token Rotation**: New refresh token on each refresh
5. **Token Revocation**: Logout invalidates refresh tokens
6. **Email Normalization**: Emails are lowercased and trimmed
7. **Rate Limiting**: Endpoints are rate-limited
8. **Account Status**: Checks for suspended/inactive accounts
9. **Secure Token Storage**: Refresh tokens stored in database
10. **Error Messages**: Generic messages to prevent user enumeration

## Dependencies

- `@nestjs/common`: NestJS core functionality
- `@nestjs/jwt`: JWT token generation and verification
- `@nestjs/passport`: Passport integration
- `@nestjs/config`: Configuration management
- `bcrypt`: Password hashing (^5.1.1)
- `passport-jwt`: JWT authentication strategy
- `class-validator`: DTO validation
- `class-transformer`: DTO transformation

## Module Structure

```
auth/
├── auth.module.ts              # Module configuration
├── auth.service.ts             # Core authentication service
├── auth.service.spec.ts        # Unit tests
├── auth.controller.ts          # API endpoints
├── index.ts                    # Public exports
├── README.md                   # This file
├── dto/                        # Data Transfer Objects
│   ├── register.dto.ts
│   ├── login.dto.ts
│   ├── refresh-token.dto.ts
│   ├── auth-response.dto.ts
│   ├── forgot-password.dto.ts
│   ├── reset-password.dto.ts
│   └── verify-email.dto.ts
├── guards/                     # Route guards
│   ├── jwt-auth.guard.ts
│   ├── roles.guard.ts
│   ├── customer.guard.ts
│   ├── vendor.guard.ts
│   ├── admin.guard.ts
│   ├── vendor-or-admin.guard.ts
│   └── index.ts
├── decorators/                 # Custom decorators
│   ├── current-user.decorator.ts
│   ├── roles.decorator.ts
│   ├── public.decorator.ts
│   └── index.ts
└── strategies/                 # Passport strategies
    ├── jwt.strategy.ts
    ├── jwt-refresh.strategy.ts
    └── index.ts
```

## Usage Example

```typescript
import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [AuthModule],
})
export class AppModule {}
```

```typescript
import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, CurrentUser } from './auth';

@Controller('profile')
export class ProfileController {
  @Get()
  @UseGuards(JwtAuthGuard)
  getProfile(@CurrentUser() user) {
    return user;
  }
}
```

## Notes

- Passwords are never stored in plain text
- All passwords are hashed using bcrypt before storage
- Password verification uses constant-time comparison via bcrypt.compare()
- Email verification tokens expire after 24 hours
- Password reset tokens expire after 1 hour
- Refresh tokens are stored in the database for revocation
- Failed login attempts do not reveal whether email exists
- Account status is checked on every login
- Last login timestamp is updated on successful login
