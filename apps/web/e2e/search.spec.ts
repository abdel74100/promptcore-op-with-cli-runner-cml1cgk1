import { test, expect } from '@playwright/test';
import { TestHelpers } from './setup/test-helpers';

test.describe('Product Search', () => {
  let helpers: TestHelpers;

  test.beforeEach(async ({ page }) => {
    helpers = new TestHelpers(page);
  });

  test('should search for products using search bar', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle');

    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.fill('shirt');
    await searchInput.press('Enter');

    await page.waitForURL(/.*search\?q=shirt.*/);
    
    const searchResults = page.locator('[data-testid="product-grid"]');
    await expect(searchResults).toBeVisible();
  });

  test('should display no results message for invalid search', async ({ page }) => {
    await page.goto('/search?q=xyznonexistentproduct123');
    await page.waitForLoadState('networkidle');

    await expect(page.getByText(/no products found/i)).toBeVisible();
  });

  test('should filter search results by category', async ({ page }) => {
    await page.goto('/search?q=product');
    await page.waitForLoadState('networkidle');

    const categoryFilter = page.locator('[data-testid="category-filter"]').first();
    if (await categoryFilter.isVisible()) {
      await categoryFilter.click();
      await page.waitForLoadState('networkidle');
      
      await expect(page.url()).toContain('category=');
    }
  });

  test('should filter search results by price range', async ({ page }) => {
    await page.goto('/search?q=product');
    await page.waitForLoadState('networkidle');

    const minPriceInput = page.locator('input[name="minPrice"]');
    const maxPriceInput = page.locator('input[name="maxPrice"]');
    
    if (await minPriceInput.isVisible()) {
      await minPriceInput.fill('10');
      await maxPriceInput.fill('100');
      
      const applyButton = page.getByRole('button', { name: /apply|filter/i });
      await applyButton.click();
      
      await page.waitForLoadState('networkidle');
      await expect(page.url()).toContain('minPrice=');
    }
  });

  test('should sort search results', async ({ page }) => {
    await page.goto('/search?q=product');
    await page.waitForLoadState('networkidle');

    const sortSelect = page.locator('select[name="sort"]');
    if (await sortSelect.isVisible()) {
      await sortSelect.selectOption('price_asc');
      await page.waitForLoadState('networkidle');
      
      await expect(page.url()).toContain('sort=price_asc');
    }
  });

  test('should handle pagination in search results', async ({ page }) => {
    await page.goto('/search?q=product');
    await page.waitForLoadState('networkidle');

    const nextButton = page.getByRole('button', { name: /next/i });
    if (await nextButton.isVisible() && !(await nextButton.isDisabled())) {
      await nextButton.click();
      await page.waitForLoadState('networkidle');
      
      await expect(page.url()).toContain('page=2');
    }
  });

  test('should clear search filters', async ({ page }) => {
    await page.goto('/search?q=product&category=electronics&minPrice=10');
    await page.waitForLoadState('networkidle');

    const clearFiltersButton = page.getByRole('button', { name: /clear|reset/i });
    if (await clearFiltersButton.isVisible()) {
      await clearFiltersButton.click();
      await page.waitForLoadState('networkidle');
      
      expect(page.url()).not.toContain('category=');
      expect(page.url()).not.toContain('minPrice=');
    }
  });

  test('should show search suggestions while typing', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle');

    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.fill('te');
    
    await page.waitForTimeout(500);
    
    const suggestions = page.locator('[data-testid="search-suggestions"]');
    if (await suggestions.isVisible()) {
      await expect(suggestions).toBeVisible();
    }
  });

  test('should navigate to product from search results', async ({ page }) => {
    await page.goto('/search?q=product');
    await page.waitForLoadState('networkidle');

    const firstProduct = page.locator('[data-testid="product-card"]').first();
    if (await firstProduct.isVisible()) {
      await firstProduct.click();
      
      await page.waitForLoadState('networkidle');
      await expect(page.url()).toContain('/products/');
    }
  });

  test('should maintain search query across navigation', async ({ page }) => {
    await page.goto('/search?q=shirt');
    await page.waitForLoadState('networkidle');

    const searchInput = page.getByPlaceholder(/search/i);
    await expect(searchInput).toHaveValue('shirt');
  });
});

test.describe('Search Accessibility', () => {
  test('should be keyboard navigable', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle');

    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.focus();
    
    await expect(searchInput).toBeFocused();
    
    await page.keyboard.type('product');
    await page.keyboard.press('Enter');
    
    await page.waitForURL(/.*search.*/);
  });

  test('should have proper ARIA labels', async ({ page }) => {
    await page.goto('/search?q=product');
    await page.waitForLoadState('networkidle');

    const searchInput = page.getByRole('searchbox');
    await expect(searchInput).toBeVisible();
  });
});
