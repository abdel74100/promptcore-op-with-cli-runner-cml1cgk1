import { OrderStatus, PaymentStatus, FulfillmentStatus } from '@prisma/client';

export const createMockOrder = (overrides?: any) => {
  const baseOrder = {
    id: 'order-test-123',
    orderNumber: 'ORD-2024-001',
    userId: 'user-test-123',
    email: 'test@example.com',
    status: OrderStatus.PENDING,
    paymentStatus: PaymentStatus.PENDING,
    fulfillmentStatus: FulfillmentStatus.UNFULFILLED,
    subtotal: 99.99,
    tax: 10.00,
    shipping: 5.00,
    discount: 0,
    total: 114.99,
    currency: 'USD',
    notes: null,
    cancelledAt: null,
    cancelReason: null,
    paidAt: null,
    fulfilledAt: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  return {
    ...baseOrder,
    ...overrides,
  };
};

export const createMockOrderItem = (overrides?: any) => {
  return {
    id: 'order-item-test-123',
    orderId: 'order-test-123',
    productId: 'product-test-123',
    variantId: null,
    vendorId: 'vendor-test-123',
    name: 'Test Product',
    sku: 'TEST-SKU-001',
    quantity: 1,
    price: 99.99,
    total: 99.99,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
};

export const createMockOrderWithItems = (overrides?: any) => {
  const order = createMockOrder(overrides?.order);
  
  return {
    ...order,
    items: overrides?.items || [createMockOrderItem({ orderId: order.id })],
    shippingAddress: overrides?.shippingAddress || {
      id: 'address-test-123',
      orderId: order.id,
      firstName: 'Test',
      lastName: 'User',
      company: null,
      address1: '123 Test St',
      address2: null,
      city: 'Test City',
      state: 'TS',
      postalCode: '12345',
      country: 'US',
      phone: '+1234567890',
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    billingAddress: overrides?.billingAddress || {
      id: 'billing-address-test-123',
      orderId: order.id,
      firstName: 'Test',
      lastName: 'User',
      company: null,
      address1: '123 Test St',
      address2: null,
      city: 'Test City',
      state: 'TS',
      postalCode: '12345',
      country: 'US',
      phone: '+1234567890',
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
  };
};
