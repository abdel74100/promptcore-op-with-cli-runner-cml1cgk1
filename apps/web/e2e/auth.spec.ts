import { test, expect } from '@playwright/test';
import { generateTestEmail, generateTestUser } from './setup/test-helpers';

test.describe('Authentication Flow', () => {
  test.describe('User Registration', () => {
    test('should successfully register a new user', async ({ page }) => {
      const testUser = generateTestUser();
      
      await page.goto('/register');
      await expect(page).toHaveTitle(/Register/i);

      await page.fill('input[name="name"]', testUser.name);
      await page.fill('input[name="email"]', testUser.email);
      await page.fill('input[name="password"]', testUser.password);
      await page.fill('input[name="confirmPassword"]', testUser.password);

      await page.click('button[type="submit"]');

      await page.waitForURL('/login?registered=true');
      await expect(page.locator('text=registered successfully')).toBeVisible();
    });

    test('should show validation errors for invalid inputs', async ({ page }) => {
      await page.goto('/register');

      await page.click('button[type="submit"]');

      await expect(page.locator('text=/name.*required/i')).toBeVisible();
      await expect(page.locator('text=/email.*required/i')).toBeVisible();
      await expect(page.locator('text=/password.*required/i')).toBeVisible();
    });

    test('should prevent registration with existing email', async ({ page }) => {
      const existingUser = generateTestUser();
      
      await page.goto('/register');
      await page.fill('input[name="name"]', existingUser.name);
      await page.fill('input[name="email"]', 'existing@test.com');
      await page.fill('input[name="password"]', existingUser.password);
      await page.fill('input[name="confirmPassword"]', existingUser.password);

      await page.click('button[type="submit"]');

      await expect(page.locator('text=/already exists/i')).toBeVisible();
    });

    test('should validate password confirmation match', async ({ page }) => {
      const testUser = generateTestUser();
      
      await page.goto('/register');
      await page.fill('input[name="name"]', testUser.name);
      await page.fill('input[name="email"]', testUser.email);
      await page.fill('input[name="password"]', testUser.password);
      await page.fill('input[name="confirmPassword"]', 'DifferentPassword123!');

      await page.click('button[type="submit"]');

      await expect(page.locator('text=/password.*match/i')).toBeVisible();
    });

    test('should enforce password strength requirements', async ({ page }) => {
      const testUser = generateTestUser();
      
      await page.goto('/register');
      await page.fill('input[name="name"]', testUser.name);
      await page.fill('input[name="email"]', testUser.email);
      await page.fill('input[name="password"]', 'weak');
      await page.fill('input[name="confirmPassword"]', 'weak');

      await page.click('button[type="submit"]');

      await expect(page.locator('text=/password.*strong/i')).toBeVisible();
    });
  });

  test.describe('User Login', () => {
    test('should successfully login with valid credentials', async ({ page }) => {
      await page.goto('/login');
      await expect(page).toHaveTitle(/Login/i);

      await page.fill('input[name="email"]', 'test@example.com');
      await page.fill('input[name="password"]', 'Test123456!');

      await page.click('button[type="submit"]');

      await page.waitForURL('/');
      await expect(page.locator('text=/welcome/i')).toBeVisible();
    });

    test('should show error for invalid credentials', async ({ page }) => {
      await page.goto('/login');

      await page.fill('input[name="email"]', 'invalid@example.com');
      await page.fill('input[name="password"]', 'WrongPassword123!');

      await page.click('button[type="submit"]');

      await expect(page.locator('text=/invalid.*credentials/i')).toBeVisible();
      await expect(page).toHaveURL(/\/login/);
    });

    test('should show validation errors for empty fields', async ({ page }) => {
      await page.goto('/login');

      await page.click('button[type="submit"]');

      await expect(page.locator('text=/email.*required/i')).toBeVisible();
      await expect(page.locator('text=/password.*required/i')).toBeVisible();
    });

    test('should redirect to intended page after login', async ({ page, context }) => {
      await context.clearCookies();
      
      await page.goto('/dashboard');
      await page.waitForURL(/\/login/);

      await page.fill('input[name="email"]', 'test@example.com');
      await page.fill('input[name="password"]', 'Test123456!');
      await page.click('button[type="submit"]');

      await page.waitForURL('/dashboard');
      await expect(page).toHaveURL('/dashboard');
    });

    test('should persist session after page reload', async ({ page, context }) => {
      await page.goto('/login');
      await page.fill('input[name="email"]', 'test@example.com');
      await page.fill('input[name="password"]', 'Test123456!');
      await page.click('button[type="submit"]');
      await page.waitForURL('/');

      await page.reload();

      await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
      await expect(page.locator('text=/login/i')).not.toBeVisible();
    });
  });

  test.describe('User Logout', () => {
    test('should successfully logout user', async ({ page }) => {
      await page.goto('/login');
      await page.fill('input[name="email"]', 'test@example.com');
      await page.fill('input[name="password"]', 'Test123456!');
      await page.click('button[type="submit"]');
      await page.waitForURL('/');

      await page.click('[data-testid="user-menu"]');
      await page.click('text=/logout/i');

      await page.waitForURL('/');
      await expect(page.locator('text=/login/i')).toBeVisible();
      await expect(page.locator('[data-testid="user-menu"]')).not.toBeVisible();
    });

    test('should clear session data on logout', async ({ page, context }) => {
      await page.goto('/login');
      await page.fill('input[name="email"]', 'test@example.com');
      await page.fill('input[name="password"]', 'Test123456!');
      await page.click('button[type="submit"]');
      await page.waitForURL('/');

      await page.click('[data-testid="user-menu"]');
      await page.click('text=/logout/i');

      const cookies = await context.cookies();
      const authCookie = cookies.find(c => c.name === 'auth-token');
      expect(authCookie).toBeUndefined();
    });
  });

  test.describe('Password Reset', () => {
    test('should request password reset', async ({ page }) => {
      await page.goto('/forgot-password');

      await page.fill('input[name="email"]', 'test@example.com');
      await page.click('button[type="submit"]');

      await expect(page.locator('text=/reset link sent/i')).toBeVisible();
    });

    test('should validate email format for password reset', async ({ page }) => {
      await page.goto('/forgot-password');

      await page.fill('input[name="email"]', 'invalid-email');
      await page.click('button[type="submit"]');

      await expect(page.locator('text=/valid email/i')).toBeVisible();
    });
  });

  test.describe('Protected Routes', () => {
    test('should redirect unauthenticated users to login', async ({ page, context }) => {
      await context.clearCookies();
      
      await page.goto('/dashboard');
      await page.waitForURL(/\/login/);
      await expect(page).toHaveURL(/\/login/);
    });

    test('should allow authenticated users to access protected routes', async ({ page }) => {
      await page.goto('/login');
      await page.fill('input[name="email"]', 'test@example.com');
      await page.fill('input[name="password"]', 'Test123456!');
      await page.click('button[type="submit"]');
      await page.waitForURL('/');

      await page.goto('/dashboard');
      await expect(page).toHaveURL('/dashboard');
      await expect(page.locator('h1')).toContainText(/dashboard/i);
    });
  });
});
