# 🚨 CRITICAL FIXES REQUIRED - IMMEDIATE ACTION

## Priority 1: SECURITY VULNERABILITIES (MUST FIX BEFORE PRODUCTION)

### 1. Hard-coded Secrets in Production Code
**Risk Level:** CRITICAL
**Files:**
- `apps/api/src/auth/strategies/jwt.strategy.ts:16`
- `apps/api/src/auth/strategies/jwt-refresh.strategy.ts:16`
- `apps/api/src/auth/auth.module.ts:18`
- `apps/web/.env.example` (NEXTAUTH_SECRET)

**Issue:**
```typescript
// NEVER DO THIS:
secretOrKey: configService.get<string>('JWT_SECRET') || 'your-secret-key-change-in-production'
```

**Fix:**
```typescript
// Remove fallback entirely - fail fast if not configured
const secret = configService.get<string>('JWT_SECRET');
if (!secret) {
  throw new Error('JWT_SECRET must be configured');
}
secretOrKey: secret
```

---

### 2. SQL Injection via Unsanitized Query Parameters
**Risk Level:** CRITICAL
**Files:**
- `apps/api/src/categories/categories.service.ts`
- `apps/api/src/products/products.service.ts`
- `apps/api/src/orders/orders.service.ts`

**Issue:** User input directly used in Prisma queries without validation

**Fix:** Add DTOs with class-validator decorators:
```typescript
import { IsString, IsOptional, IsInt, Min, Max } from 'class-validator';

export class QueryCategoriesDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
  
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}
```

---

### 3. Missing Rate Limiting on Authentication Endpoints
**Risk Level:** HIGH
**Files:**
- `apps/api/src/auth/auth.controller.ts`

**Issue:** No brute force protection on login/register

**Fix:**
```typescript
import { Throttle } from '@nestjs/throttler';

@Throttle({ default: { limit: 5, ttl: 60000 } }) // 5 requests per minute
@Post('login')
async login(@Body() loginDto: LoginDto) {
  // ...
}
```

---

### 4. Insecure Password Reset Token Storage
**Risk Level:** HIGH
**Files:**
- `apps/api/src/auth/auth.service.ts:248-249`

**Issue:** Plain text token stored in database
```typescript
const resetToken = crypto.randomBytes(32).toString('hex');
const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
// Only hashedToken should be stored, but resetToken is sent in email
```

**Fix:** Use time-limited signed tokens instead:
```typescript
const resetToken = this.jwtService.sign(
  { sub: user.id, type: 'password_reset' },
  { secret: this.configService.get('PASSWORD_RESET_SECRET'), expiresIn: '1h' }
);
```

---

### 5. Missing Input Validation on File Uploads
**Risk Level:** HIGH
**Files:**
- `apps/api/src/vendors/services/document-upload.service.ts`

**Issue:** No file type/size validation before storage

**Fix:**
```typescript
const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
  throw new BadRequestException('Invalid file type');
}
if (file.size > MAX_FILE_SIZE) {
  throw new BadRequestException('File too large');
}
```

---

### 6. Vulnerable Middleware Security Headers
**Risk Level:** MEDIUM
**Files:**
- `apps/web/src/middleware.ts`

**Issue:** Missing CSP, weak Permissions-Policy

**Fix:**
```typescript
response.headers.set(
  'Content-Security-Policy',
  "default-src 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com; frame-src https://js.stripe.com; connect-src 'self' https://api.stripe.com"
);
response.headers.set(
  'Permissions-Policy',
  'camera=(), microphone=(), geolocation=(), payment=(self "https://js.stripe.com")'
);
```

---

### 7. No CSRF Protection on State-Changing Operations
**Risk Level:** MEDIUM
**Files:**
- All POST/PUT/DELETE endpoints

**Fix:** Enable CSRF tokens:
```typescript
// In main.ts
app.use(csurf({ cookie: true }));
```

---

### 8. Exposed Sensitive Data in Error Messages
**Risk Level:** MEDIUM
**Files:**
- `apps/api/src/auth/auth.service.ts` (multiple catch blocks)

**Issue:**
```typescript
catch (error) {
  this.logger.error('Login failed', error); // Logs full error with stack trace
  throw new InternalServerErrorException('Failed to login'); // Good
}
```

**Fix:** Never log sensitive data (passwords, tokens, etc.)

---

## Priority 2: CODE QUALITY ISSUES

### 9. Race Conditions in Order Creation
**Risk Level:** HIGH
**Files:**
- `apps/api/src/orders/orders.service.ts:73-276`

**Issue:** Stock check and deduction not atomic - two users can purchase the last item

**Fix:**
```typescript
// Use database-level locking
await tx.$executeRaw`
  UPDATE products 
  SET stock = stock - ${item.quantity}
  WHERE id = ${item.productId} AND stock >= ${item.quantity}
`;

if (result.count === 0) {
  throw new BadRequestException('Insufficient stock');
}
```

---

### 10. N+1 Query Problem in Product Listings
**Risk Level:** MEDIUM
**Files:**
- `apps/api/src/products/products.service.ts`

**Issue:** Individual queries for each product's vendor/category

**Fix:**
```typescript
include: {
  vendor: { select: { id: true, businessName: true, slug: true } },
  category: { select: { id: true, name: true, slug: true } },
  images: true,
  variants: where.includeVariants ? true : false,
}
```

---

## Priority 3: PERFORMANCE OPTIMIZATIONS

### 11. Missing Database Indexes
**Risk Level:** MEDIUM
**Files:**
- `packages/database/prisma/schema.prisma`

**Add:**
```prisma
@@index([email, status]) // Composite for auth queries
@@index([createdAt(sort: Desc)]) // For ordered listings
@@index([vendorId, status, createdAt]) // For vendor dashboards
```

---

### 12. Unbounded Query Results
**Risk Level:** LOW
**Files:**
- `apps/api/src/categories/categories.service.ts:87`

**Issue:**
```typescript
const limit = Math.min(query.limit || 20, 100); // Good!
// But missing in some services
```

**Fix:** Add max limits to ALL query endpoints

---

## Immediate Action Items

1. **TODAY:** Fix Priority 1 items #1-4 (secrets, SQL injection, rate limiting, tokens)
2. **THIS WEEK:** Fix #5-8 (file validation, headers, CSRF, error logging)
3. **BEFORE LAUNCH:** Fix #9-10 (race conditions, N+1)
4. **POST-LAUNCH:** Optimize #11-12 (indexes, query limits)

## Testing Required After Fixes

- [ ] Re-run all unit tests
- [ ] Re-run E2E tests
- [ ] Penetration testing on auth endpoints
- [ ] Load testing on order creation
- [ ] Security audit by external team

---

*Generated: 2026-01-30*
*Reviewer: Code Review Agent*
