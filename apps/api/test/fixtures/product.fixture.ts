import { ProductStatus } from '@prisma/client';

export const createMockProduct = (overrides?: any) => {
  const baseProduct = {
    id: 'product-test-123',
    vendorId: 'vendor-test-123',
    categoryId: 'category-test-123',
    name: 'Test Product',
    slug: 'test-product',
    description: 'This is a test product',
    price: 99.99,
    compareAtPrice: 129.99,
    cost: 50.00,
    sku: 'TEST-SKU-001',
    barcode: '1234567890123',
    trackInventory: true,
    inventoryQuantity: 100,
    lowStockThreshold: 10,
    weight: 1.5,
    weightUnit: 'kg',
    requiresShipping: true,
    taxable: true,
    status: ProductStatus.ACTIVE,
    featured: false,
    tags: ['test', 'electronics'],
    metaTitle: 'Test Product - Buy Now',
    metaDescription: 'Buy our amazing test product',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  return {
    ...baseProduct,
    ...overrides,
  };
};

export const createMockProductWithRelations = (overrides?: any) => {
  const product = createMockProduct(overrides?.product);
  
  return {
    ...product,
    vendor: {
      id: product.vendorId,
      businessName: 'Test Vendor',
      slug: 'test-vendor',
      ...overrides?.vendor,
    },
    category: {
      id: product.categoryId,
      name: 'Test Category',
      slug: 'test-category',
      ...overrides?.category,
    },
    images: overrides?.images || [
      {
        id: 'image-test-1',
        productId: product.id,
        url: 'https://example.com/image1.jpg',
        alt: 'Test Image 1',
        position: 0,
        createdAt: new Date('2024-01-01'),
      },
    ],
    variants: overrides?.variants || [],
  };
};

export const createMockCategory = (overrides?: any) => {
  return {
    id: 'category-test-123',
    name: 'Test Category',
    slug: 'test-category',
    description: 'Test category description',
    parentId: null,
    image: null,
    icon: null,
    featured: false,
    position: 0,
    metaTitle: null,
    metaDescription: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
};
