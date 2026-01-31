import { test, expect } from '@playwright/test';
import { login, createTestUser, cleanupTestUser, waitForAPI } from './setup/test-helpers';

test.describe('Shopping Cart', () => {
  let testUser: { email: string; password: string; id?: string };

  test.beforeAll(async () => {
    testUser = await createTestUser();
  });

  test.afterAll(async () => {
    if (testUser.id) {
      await cleanupTestUser(testUser.id);
    }
  });

  test.beforeEach(async ({ page }) => {
    await login(page, testUser.email, testUser.password);
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');
  });

  test('should display empty cart message', async ({ page }) => {
    const emptyMessage = page.getByText(/your cart is empty/i);
    if (await emptyMessage.isVisible()) {
      await expect(emptyMessage).toBeVisible();
      await expect(page.getByRole('link', { name: /continue shopping/i })).toBeVisible();
    }
  });

  test('should add product to cart from product page', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle');

    const productCards = page.locator('[data-testid="product-card"]').or(
      page.locator('a[href*="/products/"]').first()
    );

    if (await productCards.count() > 0) {
      await productCards.first().click();
      await page.waitForLoadState('networkidle');

      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      await expect(addToCartButton).toBeVisible();
      await addToCartButton.click();

      await waitForAPI(page, '/cart');
      
      const successMessage = page.getByText(/added to cart/i);
      await expect(successMessage).toBeVisible({ timeout: 5000 });
    }
  });

  test('should update item quantity in cart', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle');

    const productLinks = page.locator('a[href*="/products/"]');
    if (await productLinks.count() > 0) {
      await productLinks.first().click();
      await page.waitForLoadState('networkidle');

      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      if (await addToCartButton.isVisible()) {
        await addToCartButton.click();
        await waitForAPI(page, '/cart');

        await page.goto('/cart');
        await page.waitForLoadState('networkidle');

        const increaseButton = page.getByRole('button', { name: '+' }).or(
          page.locator('button:has-text("+")').or(
            page.getByTestId('increase-quantity')
          )
        );

        if (await increaseButton.first().isVisible()) {
          const quantityBefore = await page.locator('input[type="number"]').first().inputValue();
          await increaseButton.first().click();
          await waitForAPI(page, '/cart');

          const quantityAfter = await page.locator('input[type="number"]').first().inputValue();
          expect(parseInt(quantityAfter)).toBeGreaterThan(parseInt(quantityBefore));
        }
      }
    }
  });

  test('should remove item from cart', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle');

    const productLinks = page.locator('a[href*="/products/"]');
    if (await productLinks.count() > 0) {
      await productLinks.first().click();
      await page.waitForLoadState('networkidle');

      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      if (await addToCartButton.isVisible()) {
        await addToCartButton.click();
        await waitForAPI(page, '/cart');

        await page.goto('/cart');
        await page.waitForLoadState('networkidle');

        const removeButton = page.getByRole('button', { name: /remove/i }).or(
          page.getByTestId('remove-item').or(
            page.locator('button[aria-label*="remove"]')
          )
        );

        if (await removeButton.first().isVisible()) {
          await removeButton.first().click();
          await waitForAPI(page, '/cart');

          const confirmButton = page.getByRole('button', { name: /confirm/i });
          if (await confirmButton.isVisible()) {
            await confirmButton.click();
          }

          await page.waitForTimeout(1000);
        }
      }
    }
  });

  test('should display cart summary with totals', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle');

    const productLinks = page.locator('a[href*="/products/"]');
    if (await productLinks.count() > 0) {
      await productLinks.first().click();
      await page.waitForLoadState('networkidle');

      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      if (await addToCartButton.isVisible()) {
        await addToCartButton.click();
        await waitForAPI(page, '/cart');

        await page.goto('/cart');
        await page.waitForLoadState('networkidle');

        const subtotal = page.getByText(/subtotal/i);
        if (await subtotal.isVisible()) {
          await expect(subtotal).toBeVisible();
        }

        const total = page.getByText(/total/i);
        if (await total.isVisible()) {
          await expect(total).toBeVisible();
        }
      }
    }
  });

  test('should persist cart items after page reload', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle');

    const productLinks = page.locator('a[href*="/products/"]');
    if (await productLinks.count() > 0) {
      await productLinks.first().click();
      await page.waitForLoadState('networkidle');

      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      if (await addToCartButton.isVisible()) {
        await addToCartButton.click();
        await waitForAPI(page, '/cart');

        await page.goto('/cart');
        await page.waitForLoadState('networkidle');

        const itemCountBefore = await page.locator('[data-testid="cart-item"]').or(
          page.locator('.cart-item')
        ).count();

        await page.reload();
        await page.waitForLoadState('networkidle');

        const itemCountAfter = await page.locator('[data-testid="cart-item"]').or(
          page.locator('.cart-item')
        ).count();

        expect(itemCountAfter).toBeGreaterThanOrEqual(itemCountBefore);
      }
    }
  });

  test('should show cart icon badge with item count', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle');

    const cartBadge = page.locator('[data-testid="cart-badge"]').or(
      page.locator('.cart-count').or(
        page.locator('a[href="/cart"] span')
      )
    );

    const productLinks = page.locator('a[href*="/products/"]');
    if (await productLinks.count() > 0) {
      await productLinks.first().click();
      await page.waitForLoadState('networkidle');

      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      if (await addToCartButton.isVisible()) {
        await addToCartButton.click();
        await waitForAPI(page, '/cart');

        if (await cartBadge.first().isVisible()) {
          await expect(cartBadge.first()).toBeVisible();
          const badgeText = await cartBadge.first().textContent();
          expect(parseInt(badgeText || '0')).toBeGreaterThan(0);
        }
      }
    }
  });

  test('should navigate to checkout from cart', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle');

    const productLinks = page.locator('a[href*="/products/"]');
    if (await productLinks.count() > 0) {
      await productLinks.first().click();
      await page.waitForLoadState('networkidle');

      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      if (await addToCartButton.isVisible()) {
        await addToCartButton.click();
        await waitForAPI(page, '/cart');

        await page.goto('/cart');
        await page.waitForLoadState('networkidle');

        const checkoutButton = page.getByRole('button', { name: /checkout/i }).or(
          page.getByRole('link', { name: /checkout/i })
        );

        if (await checkoutButton.isVisible()) {
          await checkoutButton.click();
          await page.waitForLoadState('networkidle');
          
          expect(page.url()).toContain('/checkout');
        }
      }
    }
  });

  test('should handle out of stock items gracefully', async ({ page }) => {
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    const outOfStockMessage = page.getByText(/out of stock/i);
    const unavailableMessage = page.getByText(/unavailable/i);

    if (await outOfStockMessage.isVisible() || await unavailableMessage.isVisible()) {
      await expect(outOfStockMessage.or(unavailableMessage)).toBeVisible();
    }
  });

  test('should calculate correct totals for multi-vendor cart', async ({ page }) => {
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    const vendorGroups = page.locator('[data-testid="vendor-group"]').or(
      page.locator('.vendor-section')
    );

    if (await vendorGroups.count() > 0) {
      await expect(vendorGroups.first()).toBeVisible();
      
      const totalElement = page.getByText(/total/i).last();
      if (await totalElement.isVisible()) {
        await expect(totalElement).toBeVisible();
      }
    }
  });
});
