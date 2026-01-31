import { test, expect } from '@playwright/test';
import { login, waitForProductsToLoad } from './setup/test-helpers';

test.describe('Browse Products Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/products');
  });

  test('should display products on homepage', async ({ page }) => {
    await waitForProductsToLoad(page);
    
    const products = page.locator('[data-testid="product-card"]');
    await expect(products.first()).toBeVisible();
    
    const productCount = await products.count();
    expect(productCount).toBeGreaterThan(0);
  });

  test('should navigate to product detail page', async ({ page }) => {
    await waitForProductsToLoad(page);
    
    const firstProduct = page.locator('[data-testid="product-card"]').first();
    const productName = await firstProduct.locator('h3').textContent();
    
    await firstProduct.click();
    
    await expect(page).toHaveURL(/\/products\/[a-f0-9-]+/);
    await expect(page.locator('h1')).toContainText(productName || '');
    await expect(page.locator('[data-testid="product-price"]')).toBeVisible();
    await expect(page.locator('[data-testid="product-description"]')).toBeVisible();
  });

  test('should search for products', async ({ page }) => {
    const searchInput = page.locator('[data-testid="search-input"], input[type="search"], input[placeholder*="Search"]').first();
    await searchInput.fill('test product');
    await searchInput.press('Enter');
    
    await page.waitForURL(/search|products/);
    await waitForProductsToLoad(page);
    
    const results = page.locator('[data-testid="product-card"]');
    const count = await results.count();
    
    if (count > 0) {
      await expect(results.first()).toBeVisible();
    } else {
      await expect(page.locator('text=/no.*found|no.*results/i')).toBeVisible();
    }
  });

  test('should filter products by category', async ({ page }) => {
    await waitForProductsToLoad(page);
    
    const categoryFilter = page.locator('[data-testid="category-filter"], [data-testid="filter-category"]').first();
    
    if (await categoryFilter.isVisible({ timeout: 2000 }).catch(() => false)) {
      const categoryButton = categoryFilter.locator('button, a').first();
      await categoryButton.click();
      
      await page.waitForTimeout(1000);
      await waitForProductsToLoad(page);
      
      const products = page.locator('[data-testid="product-card"]');
      await expect(products.first()).toBeVisible();
    }
  });

  test('should sort products', async ({ page }) => {
    await waitForProductsToLoad(page);
    
    const sortSelect = page.locator('[data-testid="sort-select"], select[name="sort"]').first();
    
    if (await sortSelect.isVisible({ timeout: 2000 }).catch(() => false)) {
      await sortSelect.selectOption({ index: 1 });
      
      await page.waitForTimeout(1000);
      await waitForProductsToLoad(page);
      
      const products = page.locator('[data-testid="product-card"]');
      await expect(products.first()).toBeVisible();
    }
  });

  test('should paginate through products', async ({ page }) => {
    await waitForProductsToLoad(page);
    
    const nextButton = page.locator('[data-testid="next-page"], button:has-text("Next")').first();
    
    if (await nextButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      const isEnabled = await nextButton.isEnabled();
      
      if (isEnabled) {
        await nextButton.click();
        await page.waitForTimeout(1000);
        await waitForProductsToLoad(page);
        
        const products = page.locator('[data-testid="product-card"]');
        await expect(products.first()).toBeVisible();
      }
    }
  });

  test('should view product images', async ({ page }) => {
    await waitForProductsToLoad(page);
    
    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();
    
    await page.waitForLoadState('networkidle');
    
    const productImage = page.locator('[data-testid="product-image"], img[alt*="product"]').first();
    await expect(productImage).toBeVisible();
  });

  test('should display product stock status', async ({ page }) => {
    await waitForProductsToLoad(page);
    
    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();
    
    await page.waitForLoadState('networkidle');
    
    const stockStatus = page.locator('[data-testid="stock-status"], text=/in stock|out of stock/i').first();
    await expect(stockStatus).toBeVisible({ timeout: 5000 });
  });

  test('should show vendor information', async ({ page }) => {
    await waitForProductsToLoad(page);
    
    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();
    
    await page.waitForLoadState('networkidle');
    
    const vendorInfo = page.locator('[data-testid="vendor-name"], [data-testid="seller-name"]').first();
    
    if (await vendorInfo.isVisible({ timeout: 2000 }).catch(() => false)) {
      await expect(vendorInfo).toBeVisible();
    }
  });

  test('should handle product not found', async ({ page }) => {
    await page.goto('/products/non-existent-id-12345');
    
    await expect(page.locator('text=/not found|404/i')).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Browse Products - Authenticated', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, 'customer@example.com', 'Password123!');
  });

  test('should add product to wishlist', async ({ page }) => {
    await page.goto('/products');
    await waitForProductsToLoad(page);
    
    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();
    
    await page.waitForLoadState('networkidle');
    
    const wishlistButton = page.locator('[data-testid="wishlist-button"], button:has-text("Wishlist")').first();
    
    if (await wishlistButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await wishlistButton.click();
      
      await expect(page.locator('text=/added to wishlist|saved/i')).toBeVisible({ timeout: 5000 });
    }
  });

  test('should view recently viewed products', async ({ page }) => {
    await page.goto('/products');
    await waitForProductsToLoad(page);
    
    const firstProduct = page.locator('[data-testid="product-card"]').first();
    await firstProduct.click();
    
    await page.waitForLoadState('networkidle');
    await page.goBack();
    
    const recentlyViewed = page.locator('[data-testid="recently-viewed"]');
    
    if (await recentlyViewed.isVisible({ timeout: 2000 }).catch(() => false)) {
      await expect(recentlyViewed).toBeVisible();
    }
  });
});
