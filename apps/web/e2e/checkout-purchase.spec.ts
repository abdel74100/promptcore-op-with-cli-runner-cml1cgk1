import { test, expect } from '@playwright/test';
import { loginAsCustomer, waitForAPI, generateTestUser, fillStripeCardElement } from './setup/test-helpers';

test.describe('Checkout and Purchase Flow', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsCustomer(page);
  });

  test('should complete full purchase flow with Stripe payment', async ({ page }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await expect(firstProduct).toBeVisible();
    await firstProduct.click();

    await page.waitForURL(/\/products\/[a-f0-9-]+/);
    await waitForAPI(page, '/api/v1/products/');

    const addToCartButton = page.getByRole('button', { name: /add to cart/i });
    await expect(addToCartButton).toBeEnabled();
    await addToCartButton.click();

    await expect(page.getByText(/added to cart/i)).toBeVisible();

    await page.goto('/cart');
    await waitForAPI(page, '/api/v1/cart');

    const cartItems = page.locator('[data-testid="cart-item"]');
    await expect(cartItems).toHaveCount(1);

    const checkoutButton = page.getByRole('button', { name: /proceed to checkout/i });
    await expect(checkoutButton).toBeEnabled();
    await checkoutButton.click();

    await page.waitForURL('/checkout');
    await waitForAPI(page, '/api/v1/payments/create-intent');

    await page.fill('[name="shippingAddress.fullName"]', 'John Doe');
    await page.fill('[name="shippingAddress.addressLine1"]', '123 Main St');
    await page.fill('[name="shippingAddress.city"]', 'Paris');
    await page.fill('[name="shippingAddress.postalCode"]', '75001');
    await page.fill('[name="shippingAddress.country"]', 'France');
    await page.fill('[name="shippingAddress.phone"]', '+33612345678');

    await page.check('[name="billingAddressSameAsShipping"]');

    await fillStripeCardElement(page, '4242424242424242', '12/25', '123');

    const placeOrderButton = page.getByRole('button', { name: /place order|complete purchase/i });
    await expect(placeOrderButton).toBeEnabled();

    const orderConfirmationPromise = page.waitForURL(/\/checkout\/success/);
    await placeOrderButton.click();

    await orderConfirmationPromise;

    await expect(page.getByText(/order confirmed|thank you/i)).toBeVisible();
    await expect(page.getByText(/order #/i)).toBeVisible();

    const orderNumber = await page.locator('[data-testid="order-number"]').textContent();
    expect(orderNumber).toBeTruthy();
  });

  test('should add multiple products to cart from different vendors', async ({ page }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');

    const products = page.locator('[data-testid="product-card"]');
    await expect(products.first()).toBeVisible();

    for (let i = 0; i < 3; i++) {
      await products.nth(i).click();
      await page.waitForURL(/\/products\/[a-f0-9-]+/);
      await waitForAPI(page, '/api/v1/products/');

      const addToCartButton = page.getByRole('button', { name: /add to cart/i });
      await addToCartButton.click();
      await expect(page.getByText(/added to cart/i)).toBeVisible({ timeout: 5000 });

      await page.goto('/products');
      await waitForAPI(page, '/api/v1/products');
    }

    await page.goto('/cart');
    await waitForAPI(page, '/api/v1/cart');

    const cartItems = page.locator('[data-testid="cart-item"]');
    await expect(cartItems).toHaveCount(3);

    const vendors = page.locator('[data-testid="vendor-section"]');
    const vendorCount = await vendors.count();
    expect(vendorCount).toBeGreaterThan(0);
  });

  test('should update cart item quantity', async ({ page }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();
    await page.waitForURL(/\/products\/[a-f0-9-]+/);

    const addToCartButton = page.getByRole('button', { name: /add to cart/i });
    await addToCartButton.click();
    await expect(page.getByText(/added to cart/i)).toBeVisible();

    await page.goto('/cart');
    await waitForAPI(page, '/api/v1/cart');

    const quantityInput = page.locator('[data-testid="quantity-input"]').first();
    await quantityInput.fill('3');
    await page.keyboard.press('Enter');

    await waitForAPI(page, '/api/v1/cart/items/');
    await page.waitForTimeout(1000);

    const updatedQuantity = await quantityInput.inputValue();
    expect(updatedQuantity).toBe('3');
  });

  test('should remove item from cart', async ({ page }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();

    const addToCartButton = page.getByRole('button', { name: /add to cart/i });
    await addToCartButton.click();
    await expect(page.getByText(/added to cart/i)).toBeVisible();

    await page.goto('/cart');
    await waitForAPI(page, '/api/v1/cart');

    const removeButton = page.locator('[data-testid="remove-item"]').first();
    await removeButton.click();

    await waitForAPI(page, '/api/v1/cart/items/');
    await expect(page.getByText(/cart is empty|no items/i)).toBeVisible({ timeout: 5000 });
  });

  test('should validate empty cart on checkout', async ({ page }) => {
    await page.goto('/checkout');

    await expect(page.getByText(/cart is empty|no items/i)).toBeVisible();
    await expect(page).toHaveURL(/\/(cart|products)/);
  });

  test('should handle payment failure gracefully', async ({ page }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();

    const addToCartButton = page.getByRole('button', { name: /add to cart/i });
    await addToCartButton.click();
    await expect(page.getByText(/added to cart/i)).toBeVisible();

    await page.goto('/cart');
    const checkoutButton = page.getByRole('button', { name: /proceed to checkout/i });
    await checkoutButton.click();

    await page.waitForURL('/checkout');
    await waitForAPI(page, '/api/v1/payments/create-intent');

    await page.fill('[name="shippingAddress.fullName"]', 'John Doe');
    await page.fill('[name="shippingAddress.addressLine1"]', '123 Main St');
    await page.fill('[name="shippingAddress.city"]', 'Paris');
    await page.fill('[name="shippingAddress.postalCode"]', '75001');
    await page.fill('[name="shippingAddress.country"]', 'France');
    await page.fill('[name="shippingAddress.phone"]', '+33612345678');

    await fillStripeCardElement(page, '4000000000000002', '12/25', '123');

    const placeOrderButton = page.getByRole('button', { name: /place order|complete purchase/i });
    await placeOrderButton.click();

    await expect(page.getByText(/payment failed|declined|error/i)).toBeVisible({ timeout: 10000 });
  });

  test('should persist cart across sessions', async ({ page, context }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();

    const addToCartButton = page.getByRole('button', { name: /add to cart/i });
    await addToCartButton.click();
    await expect(page.getByText(/added to cart/i)).toBeVisible();

    await context.storageState({ path: 'e2e/.auth/customer.json' });
    await page.close();

    const newPage = await context.newPage();
    await newPage.goto('/cart');
    await waitForAPI(newPage, '/api/v1/cart');

    const cartItems = newPage.locator('[data-testid="cart-item"]');
    await expect(cartItems).toHaveCount(1);

    await newPage.close();
  });

  test('should display order summary with correct calculations', async ({ page }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();

    const priceText = await page.locator('[data-testid="product-price"]').textContent();
    const productPrice = parseFloat(priceText?.replace(/[^0-9.]/g, '') || '0');

    const addToCartButton = page.getByRole('button', { name: /add to cart/i });
    await addToCartButton.click();
    await expect(page.getByText(/added to cart/i)).toBeVisible();

    await page.goto('/cart');
    await waitForAPI(page, '/api/v1/cart');

    const subtotalText = await page.locator('[data-testid="subtotal"]').textContent();
    const subtotal = parseFloat(subtotalText?.replace(/[^0-9.]/g, '') || '0');

    expect(Math.abs(subtotal - productPrice)).toBeLessThan(0.01);
  });

  test('should validate shipping address fields', async ({ page }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();

    const addToCartButton = page.getByRole('button', { name: /add to cart/i });
    await addToCartButton.click();
    await expect(page.getByText(/added to cart/i)).toBeVisible();

    await page.goto('/cart');
    const checkoutButton = page.getByRole('button', { name: /proceed to checkout/i });
    await checkoutButton.click();

    await page.waitForURL('/checkout');
    await waitForAPI(page, '/api/v1/payments/create-intent');

    const placeOrderButton = page.getByRole('button', { name: /place order|complete purchase/i });
    await placeOrderButton.click();

    await expect(page.getByText(/required|must be filled/i).first()).toBeVisible({ timeout: 3000 });
  });

  test('should allow different billing address', async ({ page }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();

    const addToCartButton = page.getByRole('button', { name: /add to cart/i });
    await addToCartButton.click();
    await expect(page.getByText(/added to cart/i)).toBeVisible();

    await page.goto('/cart');
    const checkoutButton = page.getByRole('button', { name: /proceed to checkout/i });
    await checkoutButton.click();

    await page.waitForURL('/checkout');
    await waitForAPI(page, '/api/v1/payments/create-intent');

    await page.fill('[name="shippingAddress.fullName"]', 'John Doe');
    await page.fill('[name="shippingAddress.addressLine1"]', '123 Main St');
    await page.fill('[name="shippingAddress.city"]', 'Paris');
    await page.fill('[name="shippingAddress.postalCode"]', '75001');
    await page.fill('[name="shippingAddress.country"]', 'France');
    await page.fill('[name="shippingAddress.phone"]', '+33612345678');

    await page.uncheck('[name="billingAddressSameAsShipping"]');

    const billingSection = page.locator('[data-testid="billing-address-section"]');
    await expect(billingSection).toBeVisible();

    await page.fill('[name="billingAddress.fullName"]', 'Jane Doe');
    await page.fill('[name="billingAddress.addressLine1"]', '456 Other St');
    await page.fill('[name="billingAddress.city"]', 'Lyon');
    await page.fill('[name="billingAddress.postalCode"]', '69001');
    await page.fill('[name="billingAddress.country"]', 'France');
  });

  test('should show cart badge with item count', async ({ page }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');

    const cartBadge = page.locator('[data-testid="cart-badge"]');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();

    const addToCartButton = page.getByRole('button', { name: /add to cart/i });
    await addToCartButton.click();
    await expect(page.getByText(/added to cart/i)).toBeVisible();

    await page.waitForTimeout(1000);

    const badgeText = await cartBadge.textContent();
    const itemCount = parseInt(badgeText || '0');
    expect(itemCount).toBeGreaterThan(0);
  });

  test('should navigate to order confirmation from success page', async ({ page }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();

    const addToCartButton = page.getByRole('button', { name: /add to cart/i });
    await addToCartButton.click();
    await expect(page.getByText(/added to cart/i)).toBeVisible();

    await page.goto('/cart');
    const checkoutButton = page.getByRole('button', { name: /proceed to checkout/i });
    await checkoutButton.click();

    await page.waitForURL('/checkout');
    await waitForAPI(page, '/api/v1/payments/create-intent');

    await page.fill('[name="shippingAddress.fullName"]', 'John Doe');
    await page.fill('[name="shippingAddress.addressLine1"]', '123 Main St');
    await page.fill('[name="shippingAddress.city"]', 'Paris');
    await page.fill('[name="shippingAddress.postalCode"]', '75001');
    await page.fill('[name="shippingAddress.country"]', 'France');
    await page.fill('[name="shippingAddress.phone"]', '+33612345678');
    await page.check('[name="billingAddressSameAsShipping"]');

    await fillStripeCardElement(page, '4242424242424242', '12/25', '123');

    const placeOrderButton = page.getByRole('button', { name: /place order|complete purchase/i });
    await placeOrderButton.click();

    await page.waitForURL(/\/checkout\/success/);

    const viewOrderButton = page.getByRole('link', { name: /view order|order details/i });
    if (await viewOrderButton.isVisible()) {
      await viewOrderButton.click();
      await page.waitForURL(/\/dashboard\/orders/);
    }
  });

  test('should clear cart after successful purchase', async ({ page }) => {
    await page.goto('/products');
    await waitForAPI(page, '/api/v1/products');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();

    const addToCartButton = page.getByRole('button', { name: /add to cart/i });
    await addToCartButton.click();
    await expect(page.getByText(/added to cart/i)).toBeVisible();

    await page.goto('/cart');
    const checkoutButton = page.getByRole('button', { name: /proceed to checkout/i });
    await checkoutButton.click();

    await page.waitForURL('/checkout');
    await waitForAPI(page, '/api/v1/payments/create-intent');

    await page.fill('[name="shippingAddress.fullName"]', 'John Doe');
    await page.fill('[name="shippingAddress.addressLine1"]', '123 Main St');
    await page.fill('[name="shippingAddress.city"]', 'Paris');
    await page.fill('[name="shippingAddress.postalCode"]', '75001');
    await page.fill('[name="shippingAddress.country"]', 'France');
    await page.fill('[name="shippingAddress.phone"]', '+33612345678');
    await page.check('[name="billingAddressSameAsShipping"]');

    await fillStripeCardElement(page, '4242424242424242', '12/25', '123');

    const placeOrderButton = page.getByRole('button', { name: /place order|complete purchase/i });
    await placeOrderButton.click();

    await page.waitForURL(/\/checkout\/success/);

    await page.goto('/cart');
    await waitForAPI(page, '/api/v1/cart');

    await expect(page.getByText(/cart is empty|no items/i)).toBeVisible();
  });
});
