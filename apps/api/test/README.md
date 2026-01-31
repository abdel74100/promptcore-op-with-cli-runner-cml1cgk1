# API Testing Guide

This directory contains test configuration and test files for the API application.

## Directory Structure

```
test/
├── README.md                 # This file
├── setup.ts                  # Global test setup
├── jest-e2e.json            # E2E test configuration
├── helpers/
│   └── test-utils.ts        # Test utility functions
├── mocks/
│   ├── prisma.mock.ts       # Prisma service mocks
│   ├── config.mock.ts       # ConfigService mocks
│   └── jwt.mock.ts          # JWT service mocks
├── fixtures/
│   ├── user.fixture.ts      # User test data
│   ├── product.fixture.ts   # Product test data
│   └── order.fixture.ts     # Order test data
└── e2e/
    ├── health.e2e-spec.ts   # Health check E2E tests
    └── auth.e2e-spec.ts     # Auth E2E tests
```

## Running Tests

### Unit Tests
```bash
# Run all unit tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with coverage
pnpm test:cov
```

### E2E Tests
```bash
# Run all E2E tests
pnpm test:e2e

# Run E2E tests with coverage
pnpm test:e2e --coverage
```

### Specific Test Files
```bash
# Run specific test file
pnpm test auth.service.spec.ts

# Run tests matching pattern
pnpm test --testPathPattern=auth
```

## Writing Tests

### Unit Tests

Unit tests should be placed next to the file they're testing with the `.spec.ts` extension.

Example: `auth.service.spec.ts` for `auth.service.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { MyService } from './my.service';
import { createMockPrismaService } from '../test/mocks/prisma.mock';

describe('MyService', () => {
  let service: MyService;
  let prisma: any;

  beforeEach(async () => {
    const mockPrisma = createMockPrismaService();
    
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MyService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<MyService>(MyService);
    prisma = mockPrisma;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // Add more tests...
});
```

### E2E Tests

E2E tests should be placed in the `test/e2e/` directory with the `.e2e-spec.ts` extension.

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { setupTestApp } from '../helpers/test-utils';

describe('MyController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = await setupTestApp(moduleFixture);
  });

  afterAll(async () => {
    await app.close();
  });

  it('/api/endpoint (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/endpoint')
      .expect(200);
  });
});
```

## Test Fixtures

Fixtures provide consistent test data across tests. Use them to avoid duplication:

```typescript
import { createTestUser, createTestProduct } from '../test/fixtures';

const user = createTestUser({ email: 'custom@example.com' });
const product = createTestProduct({ name: 'Custom Product' });
```

## Mocking Services

Use the provided mock factories to create consistent mocks:

```typescript
import { createMockPrismaService } from '../test/mocks/prisma.mock';
import { createMockConfigService } from '../test/mocks/config.mock';
import { createMockJwtService } from '../test/mocks/jwt.mock';

const mockPrisma = createMockPrismaService();
const mockConfig = createMockConfigService();
const mockJwt = createMockJwtService();
```

## Best Practices

1. **Isolation**: Each test should be independent and not rely on other tests
2. **Cleanup**: Clean up test data in `afterEach` or `afterAll` hooks
3. **Descriptive Names**: Use clear, descriptive test names that explain what is being tested
4. **Arrange-Act-Assert**: Structure tests with clear setup, execution, and verification phases
5. **Mock External Services**: Always mock external services and databases in unit tests
6. **Test Edge Cases**: Include tests for error conditions and edge cases
7. **Coverage**: Aim for at least 80% code coverage
8. **Fast Tests**: Keep unit tests fast by avoiding real database connections

## Environment Variables

Tests use the `.env.test` file. Key variables:

- `NODE_ENV=test`
- `DATABASE_URL`: Test database connection
- `JWT_SECRET`: Test JWT secret
- All other config variables with test values

## Debugging Tests

### VS Code Debug Configuration

Add to `.vscode/launch.json`:

```json
{
  "type": "node",
  "request": "launch",
  "name": "Jest Debug",
  "program": "${workspaceFolder}/node_modules/.bin/jest",
  "args": [
    "--runInBand",
    "--no-cache",
    "--watchAll=false"
  ],
  "console": "integratedTerminal",
  "internalConsoleOptions": "neverOpen",
  "cwd": "${workspaceFolder}/apps/api"
}
```

### Debug Single Test

```bash
node --inspect-brk node_modules/.bin/jest --runInBand path/to/test
```

## Common Issues

### Test Database

If E2E tests fail with database errors:
1. Ensure test database exists
2. Run migrations: `pnpm prisma migrate deploy`
3. Check DATABASE_URL in .env.test

### Module Resolution

If imports fail:
1. Check `tsconfig.json` paths
2. Verify `moduleNameMapper` in jest.config.js
3. Clear Jest cache: `pnpm jest --clearCache`

### Timeout Errors

Increase timeout for slow tests:
```typescript
it('slow test', async () => {
  // test code
}, 10000); // 10 second timeout
```

## CI/CD Integration

Tests are automatically run in CI/CD pipelines. Ensure:
1. All tests pass locally before pushing
2. New features include corresponding tests
3. Maintain code coverage above threshold
