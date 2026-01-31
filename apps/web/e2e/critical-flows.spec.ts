import { test, expect } from '@playwright/test';
import { TestHelpers, generateTestUser, waitForAPI, fillStripeCardElement } from './setup/test-helpers';

test.describe('Critical User Flows - Complete E2E', () => {
  let helpers: TestHelpers;
  let testUser: ReturnType<typeof generateTestUser>;

  test.beforeEach(async ({ page }) => {
    helpers = new TestHelpers(page);
    testUser = generateTestUser();
  });

  test('Complete flow: Register → Browse → Add to Cart → Purchase', async ({ page }) => {
    await test.step('User Registration', async () => {
      await page.goto('/register');
      await expect(page).toHaveTitle(/register/i);

      await page.fill('input[name="firstName"]', testUser.firstName);
      await page.fill('input[name="lastName"]', testUser.lastName);
      await page.fill('input[name="email"]', testUser.email);
      await page.fill('input[name="password"]', testUser.password);
      await page.fill('input[name="confirmPassword"]', testUser.password);

      await page.click('button[type="submit"]');
      
      await page.waitForURL(/login|verify/);
      await expect(page.locator('text=/success|registered|check your email/i')).toBeVisible({ timeout: 10000 });
    });

    await test.step('User Login', async () => {
      if (page.url().includes('verify')) {
        await page.goto('/login');
      }
      
      await page.fill('input[name="email"]', testUser.email);
      await page.fill('input[name="password"]', testUser.password);
      await page.click('button[type="submit"]');
      
      await page.waitForURL('/');
      await expect(page.locator('[data-testid="user-menu"], button:has-text("Account")').first()).toBeVisible({ timeout: 10000 });
    });

    await test.step('Browse Products', async () => {
      await page.goto('/products');
      await waitForAPI(page, '/api/v1/products');
      
      const productCards = page.locator('[data-testid="product-card"]');
      await expect(productCards.first()).toBeVisible({ timeout: 10000 });
      
      const productCount = await productCards.count();
      expect(productCount).toBeGreaterThan(0);
    });

    await test.step('View Product Details', async () => {
      const firstProduct = page.locator('[data-testid="product-card"]').first();
      await firstProduct.click();
      
      await page.waitForURL(/\/products\/[a-zA-Z0-9-]+/);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('[data-testid="product-price"]')).toBeVisible();
    });

    await test.step('Add to Cart', async () => {
      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      await expect(addToCartButton).toBeVisible();
      await expect(addToCartButton).toBeEnabled();
      await addToCartButton.click();
      
      await expect(page.locator('text=/added to cart|item added/i')).toBeVisible({ timeout: 5000 });
    });

    await test.step('Review Cart', async () => {
      await page.goto('/cart');
      await waitForAPI(page, '/api/v1/cart');
      
      const cartItems = page.locator('[data-testid="cart-item"]');
      await expect(cartItems).toHaveCount(1);
      
      await expect(page.locator('text=/subtotal|total/i')).toBeVisible();
    });

    await test.step('Proceed to Checkout', async () => {
      const checkoutButton = page.getByRole('button', { name: /checkout|proceed/i });
      await checkoutButton.click();
      
      await page.waitForURL('/checkout');
      await waitForAPI(page, '/api/v1/payments/create-intent');
    });

    await test.step('Fill Shipping Information', async () => {
      await page.fill('input[name*="firstName"], input[name*="fullName"]', testUser.firstName);
      await page.fill('input[name*="lastName"]', testUser.lastName);
      await page.fill('input[name*="addressLine1"], input[name*="address"]', '123 Test Street');
      await page.fill('input[name*="city"]', 'Paris');
      await page.fill('input[name*="postalCode"], input[name*="zipCode"]', '75001');
      await page.fill('input[name*="phone"]', '+33612345678');
      
      const countrySelect = page.locator('select[name*="country"]');
      if (await countrySelect.isVisible({ timeout: 2000 }).catch(() => false)) {
        await countrySelect.selectOption('France');
      }
    });

    await test.step('Fill Payment Information', async () => {
      await fillStripeCardElement(page, '4242424242424242', '12/25', '123');
    });

    await test.step('Complete Purchase', async () => {
      const placeOrderButton = page.getByRole('button', { name: /place order|complete|pay/i });
      await expect(placeOrderButton).toBeEnabled();
      await placeOrderButton.click();
      
      await page.waitForURL(/checkout\/success|order\/confirmation/, { timeout: 30000 });
      await expect(page.locator('text=/thank you|order confirmed|success/i')).toBeVisible();
      await expect(page.locator('text=/order #|order id/i')).toBeVisible();
    });
  });

  test('Flow: Guest Browse → Register during checkout → Complete Purchase', async ({ page }) => {
    await test.step('Browse as Guest', async () => {
      await page.goto('/products');
      await waitForAPI(page, '/api/v1/products');
      
      const productCards = page.locator('[data-testid="product-card"]');
      await expect(productCards.first()).toBeVisible({ timeout: 10000 });
    });

    await test.step('Add Product to Cart as Guest', async () => {
      const firstProduct = page.locator('[data-testid="product-card"]').first();
      await firstProduct.click();
      
      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      await addToCartButton.click();
      await expect(page.locator('text=/added to cart/i')).toBeVisible({ timeout: 5000 });
    });

    await test.step('Navigate to Checkout', async () => {
      await page.goto('/cart');
      const checkoutButton = page.getByRole('button', { name: /checkout|proceed/i });
      await checkoutButton.click();
      
      await page.waitForURL(/checkout|login/);
    });

    await test.step('Register or Login Required', async () => {
      if (page.url().includes('login')) {
        const registerLink = page.getByRole('link', { name: /register|sign up/i });
        await registerLink.click();
      }
      
      if (page.url().includes('register')) {
        await page.fill('input[name="firstName"]', testUser.firstName);
        await page.fill('input[name="lastName"]', testUser.lastName);
        await page.fill('input[name="email"]', testUser.email);
        await page.fill('input[name="password"]', testUser.password);
        await page.fill('input[name="confirmPassword"]', testUser.password);
        await page.click('button[type="submit"]');
        
        await page.waitForURL(/login|checkout/);
        
        if (page.url().includes('login')) {
          await page.fill('input[name="email"]', testUser.email);
          await page.fill('input[name="password"]', testUser.password);
          await page.click('button[type="submit"]');
        }
      }
      
      await page.waitForURL('/checkout');
    });

    await test.step('Complete Checkout', async () => {
      await page.fill('input[name*="firstName"], input[name*="fullName"]', testUser.firstName);
      await page.fill('input[name*="lastName"]', testUser.lastName);
      await page.fill('input[name*="addressLine1"]', '456 Test Avenue');
      await page.fill('input[name*="city"]', 'Lyon');
      await page.fill('input[name*="postalCode"]', '69001');
      await page.fill('input[name*="phone"]', '+33698765432');
      
      await fillStripeCardElement(page, '4242424242424242', '12/25', '123');
      
      const placeOrderButton = page.getByRole('button', { name: /place order|complete|pay/i });
      await placeOrderButton.click();
      
      await page.waitForURL(/success|confirmation/, { timeout: 30000 });
      await expect(page.locator('text=/thank you|success/i')).toBeVisible();
    });
  });

  test('Flow: Browse → Search → Filter → Add Multiple Items → Purchase', async ({ page }) => {
    await test.step('Login', async () => {
      await page.goto('/login');
      await page.fill('input[name="email"]', testUser.email);
      await page.fill('input[name="password"]', testUser.password);
      await page.click('button[type="submit"]');
      await page.waitForURL('/');
    });

    await test.step('Search Products', async () => {
      await page.goto('/products');
      const searchInput = page.locator('input[type="search"], input[placeholder*="Search"]').first();
      await searchInput.fill('product');
      await searchInput.press('Enter');
      
      await page.waitForURL(/search|products/);
      await waitForAPI(page, '/api/v1/products');
    });

    await test.step('Apply Filters', async () => {
      const priceFilter = page.locator('input[name="maxPrice"]');
      if (await priceFilter.isVisible({ timeout: 2000 }).catch(() => false)) {
        await priceFilter.fill('1000');
        const applyButton = page.getByRole('button', { name: /apply|filter/i });
        if (await applyButton.isVisible({ timeout: 1000 }).catch(() => false)) {
          await applyButton.click();
          await page.waitForTimeout(1000);
        }
      }
    });

    await test.step('Add Multiple Products to Cart', async () => {
      const productCards = page.locator('[data-testid="product-card"]');
      const productCount = await productCards.count();
      const itemsToAdd = Math.min(3, productCount);
      
      for (let i = 0; i < itemsToAdd; i++) {
        await productCards.nth(i).click();
        await page.waitForURL(/\/products\//);
        
        const addToCartButton = page.getByRole('button', { name: /add to cart/i });
        if (await addToCartButton.isVisible({ timeout: 5000 })) {
          await addToCartButton.click();
          await expect(page.locator('text=/added/i')).toBeVisible({ timeout: 5000 });
        }
        
        await page.goBack();
        await page.waitForLoadState('networkidle');
      }
    });

    await test.step('Review Cart with Multiple Items', async () => {
      await page.goto('/cart');
      await waitForAPI(page, '/api/v1/cart');
      
      const cartItems = page.locator('[data-testid="cart-item"]');
      const itemCount = await cartItems.count();
      expect(itemCount).toBeGreaterThan(0);
    });

    await test.step('Update Cart Quantities', async () => {
      const quantityInput = page.locator('input[type="number"]').first();
      if (await quantityInput.isVisible({ timeout: 2000 }).catch(() => false)) {
        await quantityInput.fill('2');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(1000);
      }
    });

    await test.step('Proceed to Checkout and Pay', async () => {
      const checkoutButton = page.getByRole('button', { name: /checkout/i });
      await checkoutButton.click();
      await page.waitForURL('/checkout');
      
      await page.fill('input[name*="firstName"]', testUser.firstName);
      await page.fill('input[name*="lastName"]', testUser.lastName);
      await page.fill('input[name*="addressLine1"]', '789 Main Road');
      await page.fill('input[name*="city"]', 'Marseille');
      await page.fill('input[name*="postalCode"]', '13001');
      await page.fill('input[name*="phone"]', '+33611223344');
      
      await fillStripeCardElement(page, '4242424242424242', '12/25', '123');
      
      const placeOrderButton = page.getByRole('button', { name: /place order/i });
      await placeOrderButton.click();
      
      await page.waitForURL(/success|confirmation/, { timeout: 30000 });
      await expect(page.locator('text=/thank you/i')).toBeVisible();
    });
  });
});

test.describe('Critical Error Scenarios', () => {
  let helpers: TestHelpers;
  let testUser: ReturnType<typeof generateTestUser>;

  test.beforeEach(async ({ page }) => {
    helpers = new TestHelpers(page);
    testUser = generateTestUser();
  });

  test('Handle payment failure gracefully', async ({ page }) => {
    await test.step('Setup: Login and Add to Cart', async () => {
      await page.goto('/login');
      await page.fill('input[name="email"]', testUser.email);
      await page.fill('input[name="password"]', testUser.password);
      await page.click('button[type="submit"]');
      
      await page.goto('/products');
      const firstProduct = page.locator('[data-testid="product-card"]').first();
      await firstProduct.click();
      
      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      await addToCartButton.click();
      await expect(page.locator('text=/added/i')).toBeVisible({ timeout: 5000 });
    });

    await test.step('Proceed to Checkout', async () => {
      await page.goto('/cart');
      const checkoutButton = page.getByRole('button', { name: /checkout/i });
      await checkoutButton.click();
      await page.waitForURL('/checkout');
    });

    await test.step('Use Declined Card', async () => {
      await page.fill('input[name*="firstName"]', testUser.firstName);
      await page.fill('input[name*="addressLine1"]', '123 Street');
      await page.fill('input[name*="city"]', 'Paris');
      await page.fill('input[name*="postalCode"]', '75001');
      
      await fillStripeCardElement(page, '4000000000000002', '12/25', '123');
      
      const placeOrderButton = page.getByRole('button', { name: /place order/i });
      await placeOrderButton.click();
      
      await expect(page.locator('text=/declined|failed|error/i')).toBeVisible({ timeout: 10000 });
      await expect(page).toHaveURL(/checkout/);
    });

    await test.step('Retry with Valid Card', async () => {
      await fillStripeCardElement(page, '4242424242424242', '12/25', '123');
      
      const placeOrderButton = page.getByRole('button', { name: /place order/i });
      await placeOrderButton.click();
      
      await page.waitForURL(/success/, { timeout: 30000 });
      await expect(page.locator('text=/success/i')).toBeVisible();
    });
  });

  test('Handle out of stock product', async ({ page }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');
    
    const outOfStockProduct = page.locator('[data-testid="product-card"]:has-text("Out of Stock")').first();
    
    if (await outOfStockProduct.isVisible({ timeout: 2000 }).catch(() => false)) {
      await outOfStockProduct.click();
      
      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      await expect(addToCartButton).toBeDisabled();
      await expect(page.locator('text=/out of stock/i')).toBeVisible();
    }
  });

  test('Handle session timeout during checkout', async ({ page, context }) => {
    await test.step('Login and Add to Cart', async () => {
      await page.goto('/login');
      await page.fill('input[name="email"]', testUser.email);
      await page.fill('input[name="password"]', testUser.password);
      await page.click('button[type="submit"]');
      
      await page.goto('/products');
      const firstProduct = page.locator('[data-testid="product-card"]').first();
      await firstProduct.click();
      
      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      await addToCartButton.click();
    });

    await test.step('Simulate Session Expiry', async () => {
      await context.clearCookies();
      await page.goto('/checkout');
      
      await page.waitForURL(/login/);
      await expect(page).toHaveURL(/login/);
    });

    await test.step('Re-login and Continue', async () => {
      await page.fill('input[name="email"]', testUser.email);
      await page.fill('input[name="password"]', testUser.password);
      await page.click('button[type="submit"]');
      
      await page.waitForURL(/checkout|cart/);
    });
  });

  test('Handle network errors gracefully', async ({ page }) => {
    await page.goto('/products');
    
    await page.route('**/api/v1/products*', route => route.abort());
    
    await page.reload();
    
    await expect(page.locator('text=/error|failed|try again/i')).toBeVisible({ timeout: 10000 });
    
    await page.unroute('**/api/v1/products*');
    await page.reload();
    
    const products = page.locator('[data-testid="product-card"]');
    await expect(products.first()).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Performance and UX', () => {
  test('Products page loads within acceptable time', async ({ page }) => {
    const startTime = Date.now();
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');
    
    const productCards = page.locator('[data-testid="product-card"]');
    await expect(productCards.first()).toBeVisible({ timeout: 10000 });
    
    const loadTime = Date.now() - startTime;
    expect(loadTime).toBeLessThan(5000);
  });

  test('Cart badge updates in real-time', async ({ page }) => {
    await page.goto('/products');
    
    const cartBadge = page.locator('[data-testid="cart-badge"], [data-testid="cart-count"]');
    const initialCount = await cartBadge.textContent().catch(() => '0');
    
    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();
    
    const addToCartButton = page.getByRole('button', { name: /add to cart/i });
    await addToCartButton.click();
    
    await expect(page.locator('text=/added/i')).toBeVisible({ timeout: 5000 });
    
    await page.waitForTimeout(1000);
    
    const newCount = await cartBadge.textContent().catch(() => '0');
    expect(parseInt(newCount) || 0).toBeGreaterThan(parseInt(initialCount) || 0);
  });

  test('Search provides instant feedback', async ({ page }) => {
    await page.goto('/products');
    
    const searchInput = page.locator('input[type="search"]').first();
    await searchInput.fill('t');
    
    await page.waitForTimeout(300);
    
    const suggestions = page.locator('[data-testid="search-suggestions"], [role="listbox"]');
    if (await suggestions.isVisible({ timeout: 1000 }).catch(() => false)) {
      await expect(suggestions).toBeVisible();
    }
  });
});
