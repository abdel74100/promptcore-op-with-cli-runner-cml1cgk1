import { Page, expect } from '@playwright/test';

export const TEST_USER = {
  email: 'test-customer@example.com',
  password: 'Test123!@#',
  name: 'Test Customer',
};

export const TEST_VENDOR = {
  email: 'test-vendor@example.com',
  password: 'Vendor123!@#',
  name: 'Test Vendor',
};

export interface TestUser {
  id?: string;
  email: string;
  password: string;
  name: string;
}

export function generateTestEmail(prefix: string = 'test'): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  return `${prefix}-${timestamp}-${random}@example.com`;
}

export function generateTestUser(): TestUser {
  return {
    email: generateTestEmail(),
    password: 'TestPass123!@#',
    name: `Test User ${Date.now()}`,
  };
}

export async function createTestUser(): Promise<TestUser> {
  const user = generateTestUser();
  const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';
  
  try {
    const response = await fetch(`${apiURL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email,
        password: user.password,
        firstName: user.name.split(' ')[0],
        lastName: user.name.split(' ')[1] || 'User',
        role: 'CUSTOMER',
      }),
    });

    if (response.ok) {
      const data = await response.json();
      user.id = data.user?.id || data.id;
    }
  } catch (error) {
    console.warn('Failed to create test user via API, will use generated credentials:', error);
  }

  return user;
}

export async function cleanupTestUser(userId: string): Promise<void> {
  const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';
  
  try {
    await fetch(`${apiURL}/users/${userId}`, {
      method: 'DELETE',
    });
  } catch (error) {
    console.warn('Failed to cleanup test user:', error);
  }
}

export async function login(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');
  
  const emailInput = page.locator('input[name="email"], input[type="email"]').first();
  const passwordInput = page.locator('input[name="password"], input[type="password"]').first();
  const submitButton = page.locator('button[type="submit"]').first();
  
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await submitButton.click();
  
  await page.waitForURL('**/', { timeout: 10000 }).catch(() => {
    console.warn('Login redirect timeout, continuing...');
  });
  
  await page.waitForTimeout(1000);
}

export async function loginAsCustomer(page: Page): Promise<void> {
  await login(page, TEST_USER.email, TEST_USER.password);
}

export async function loginAsVendor(page: Page): Promise<void> {
  await login(page, TEST_VENDOR.email, TEST_VENDOR.password);
}

export async function logout(page: Page): Promise<void> {
  const profileButton = page.locator('[data-testid="user-menu"], button:has-text("Profile"), button:has-text("Account")').first();
  
  if (await profileButton.isVisible({ timeout: 2000 }).catch(() => false)) {
    await profileButton.click();
    const logoutButton = page.locator('button:has-text("Logout"), a:has-text("Logout")').first();
    await logoutButton.click();
    await page.waitForURL('**/login', { timeout: 5000 }).catch(() => {});
  }
}

export async function waitForAPI(page: Page, urlPattern: string): Promise<void> {
  try {
    await page.waitForResponse(
      (response) => response.url().includes(urlPattern) && response.status() < 400,
      { timeout: 10000 }
    );
  } catch (error) {
    console.warn(`API wait timeout for ${urlPattern}, continuing...`);
  }
  await page.waitForTimeout(500);
}

export async function waitForProductsToLoad(page: Page): Promise<void> {
  await page.waitForLoadState('domcontentloaded');
  
  await page.waitForSelector(
    '[data-testid="product-card"], .product-card, a[href*="/products/"]',
    { timeout: 10000, state: 'visible' }
  ).catch(() => {
    console.warn('Products not loaded, might be empty');
  });
  
  await page.waitForTimeout(500);
}

export async function fillStripeCardElement(
  page: Page,
  cardNumber: string,
  expiry: string,
  cvc: string
): Promise<void> {
  await page.waitForTimeout(2000);
  
  try {
    const cardNumberFrame = page.frameLocator('iframe[name*="cardNumber"], iframe[title*="Secure card number"]').first();
    const expiryFrame = page.frameLocator('iframe[name*="cardExpiry"], iframe[title*="Secure expiration"]').first();
    const cvcFrame = page.frameLocator('iframe[name*="cardCvc"], iframe[title*="Secure CVC"]').first();

    const cardInput = cardNumberFrame.locator('input[name="cardnumber"], input[placeholder*="Card number"]').first();
    await cardInput.waitFor({ state: 'visible', timeout: 10000 });
    await cardInput.fill(cardNumber);

    const expiryInput = expiryFrame.locator('input[name="exp-date"], input[placeholder*="MM"]').first();
    await expiryInput.waitFor({ state: 'visible', timeout: 5000 });
    await expiryInput.fill(expiry);

    const cvcInput = cvcFrame.locator('input[name="cvc"], input[placeholder*="CVC"]').first();
    await cvcInput.waitFor({ state: 'visible', timeout: 5000 });
    await cvcInput.fill(cvc);
    
    await page.waitForTimeout(1000);
  } catch (error) {
    console.warn('Failed to fill Stripe card elements, trying alternative selectors:', error);
    
    const cardInputAlt = page.locator('input[placeholder*="Card number"]').first();
    if (await cardInputAlt.isVisible({ timeout: 2000 }).catch(() => false)) {
      await cardInputAlt.fill(cardNumber);
      
      const expiryInputAlt = page.locator('input[placeholder*="MM/YY"], input[placeholder*="Expiry"]').first();
      await expiryInputAlt.fill(expiry);
      
      const cvcInputAlt = page.locator('input[placeholder*="CVC"], input[placeholder*="CVV"]').first();
      await cvcInputAlt.fill(cvc);
    }
  }
}

export class TestHelpers {
  constructor(private page: Page) {}

  async login(email: string, password: string) {
    await login(this.page, email, password);
  }

  async register(name: string, email: string, password: string) {
    await this.page.goto('/register');
    await this.page.fill('input[name="name"]', name);
    await this.page.fill('input[name="email"]', email);
    await this.page.fill('input[name="password"]', password);
    await this.page.fill('input[name="confirmPassword"]', password);
    await this.page.click('button[type="submit"]');
    await this.page.waitForURL('**/login*', { timeout: 10000 }).catch(() => {});
  }

  async logout() {
    await logout(this.page);
  }

  async searchProducts(query: string) {
    const searchInput = this.page.locator('input[placeholder*="Search"], input[type="search"]').first();
    await searchInput.fill(query);
    await searchInput.press('Enter');
    await this.page.waitForURL('**/search*', { timeout: 5000 }).catch(() => {});
  }

  async addToCart(productName?: string) {
    if (productName) {
      const productCard = this.page.locator(`[data-testid="product-card"]:has-text("${productName}")`).first();
      if (await productCard.isVisible({ timeout: 2000 }).catch(() => false)) {
        await productCard.click();
      }
    }
    
    const addToCartButton = this.page.locator(
      'button:has-text("Add to Cart"), button:has-text("Add to Bag")'
    ).first();
    
    await expect(addToCartButton).toBeVisible({ timeout: 5000 });
    await addToCartButton.click();
    
    await expect(
      this.page.locator('text=/Added to cart|Item added/i')
    ).toBeVisible({ timeout: 5000 });
  }

  async goToCart() {
    const cartButton = this.page.locator(
      '[data-testid="cart-button"], a[href*="/cart"], button:has-text("Cart")'
    ).first();
    await cartButton.click();
    await this.page.waitForURL('**/cart', { timeout: 5000 }).catch(() => {});
  }

  async proceedToCheckout() {
    await this.goToCart();
    const checkoutButton = this.page.locator(
      'button:has-text("Checkout"), button:has-text("Proceed to Checkout")'
    ).first();
    await checkoutButton.click();
    await this.page.waitForURL('**/checkout', { timeout: 5000 }).catch(() => {});
  }

  async fillShippingAddress(address: {
    fullName: string;
    addressLine1: string;
    city: string;
    postalCode: string;
    country: string;
    phone?: string;
  }) {
    await this.page.fill('input[name="fullName"], input[name="name"]', address.fullName);
    await this.page.fill('input[name="addressLine1"], input[name="address"]', address.addressLine1);
    await this.page.fill('input[name="city"]', address.city);
    await this.page.fill('input[name="postalCode"], input[name="zipCode"]', address.postalCode);
    
    const countrySelect = this.page.locator('select[name="country"]');
    if (await countrySelect.isVisible({ timeout: 2000 }).catch(() => false)) {
      await countrySelect.selectOption(address.country);
    }
    
    if (address.phone) {
      const phoneInput = this.page.locator('input[name="phone"]');
      if (await phoneInput.isVisible({ timeout: 2000 }).catch(() => false)) {
        await phoneInput.fill(address.phone);
      }
    }
  }

  async fillTestCardDetails() {
    await fillStripeCardElement(this.page, '4242424242424242', '1225', '123');
  }

  async completeOrder() {
    const placeOrderButton = this.page.locator(
      'button:has-text("Place Order"), button:has-text("Complete Order"), button[type="submit"]'
    ).last();
    await placeOrderButton.click();
    await this.page.waitForURL('**/checkout/success*', { timeout: 30000 }).catch(() => {});
  }

  async waitForToast(text: string, timeout = 5000) {
    await expect(
      this.page.locator(`[role="status"]:has-text("${text}"), [data-testid="toast"]:has-text("${text}")`)
    ).toBeVisible({ timeout });
  }

  async expectCartItemCount(count: number) {
    const cartBadge = this.page.locator('[data-testid="cart-count"], [data-testid="cart-badge"]');
    if (count > 0) {
      await expect(cartBadge).toContainText(count.toString());
    }
  }

  generateUniqueEmail(prefix: string = 'test'): string {
    return generateTestEmail(prefix);
  }

  async clearCart() {
    await this.goToCart();
    const clearButton = this.page.locator('button:has-text("Clear Cart"), button:has-text("Remove All")');
    if (await clearButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await clearButton.click();
      const confirmButton = this.page.locator('button:has-text("Confirm"), button:has-text("Yes")');
      if (await confirmButton.isVisible({ timeout: 2000 }).catch(() => false)) {
        await confirmButton.click();
      }
    }
  }

  async isLoggedIn(): Promise<boolean> {
    return this.page.locator('[data-testid="user-menu"], button:has-text("Profile"), button:has-text("Account")')
      .isVisible({ timeout: 2000 })
      .catch(() => false);
  }
}
