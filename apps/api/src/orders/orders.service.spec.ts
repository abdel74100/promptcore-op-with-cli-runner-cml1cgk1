import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  UserRole,
  ProductStatus,
} from '@prisma/client';
import { CreateOrderDto, UpdateOrderStatusDto, OrderQueryDto } from './dto';

describe('OrdersService', () => {
  let service: OrdersService;
  let prisma: PrismaService;

  const mockVendor = {
    id: 'vendor-123',
    userId: 'vendor-user-123',
    businessName: 'Test Store',
    slug: 'test-store',
    logo: 'https://example.com/logo.png',
    commissionRate: 10,
  };

  const mockProduct = {
    id: 'product-123',
    name: 'Test Product',
    slug: 'test-product',
    price: 100,
    stock: 50,
    status: ProductStatus.ACTIVE,
    sku: 'SKU-123',
    thumbnail: 'https://example.com/thumb.jpg',
    images: [{ url: 'https://example.com/image.jpg' }],
    vendorId: 'vendor-123',
    vendor: mockVendor,
    variants: [],
  };

  const mockVariant = {
    id: 'variant-123',
    productId: 'product-123',
    name: 'Size L',
    sku: 'SKU-123-L',
    price: 110,
    stock: 30,
    isAvailable: true,
    attributes: { size: 'L', color: 'Blue' },
  };

  const mockAddress = {
    id: 'address-123',
    userId: 'user-123',
    firstName: 'John',
    lastName: 'Doe',
    company: null,
    addressLine1: '123 Main St',
    addressLine2: null,
    city: 'New York',
    state: 'NY',
    postalCode: '10001',
    country: 'USA',
    phone: '+1234567890',
    isDefault: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockCartItem = {
    id: 'cart-item-123',
    userId: 'user-123',
    productId: 'product-123',
    variantId: null,
    quantity: 2,
    product: mockProduct,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockOrder = {
    id: 'order-123',
    orderNumber: 'OP-ABC123',
    userId: 'user-123',
    subtotal: 200,
    shippingCost: 5,
    taxAmount: 40,
    discountAmount: 0,
    total: 245,
    paymentStatus: PaymentStatus.PENDING,
    paymentMethod: PaymentMethod.STRIPE,
    paidAt: null,
    shippingAddressId: 'address-123',
    billingAddressId: 'address-123',
    trackingNumber: null,
    carrier: null,
    estimatedDelivery: null,
    shippedAt: null,
    deliveredAt: null,
    status: OrderStatus.PENDING,
    customerNotes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    cancelledAt: null,
    cancellationReason: null,
    items: [
      {
        id: 'item-123',
        orderId: 'order-123',
        vendorId: 'vendor-123',
        productId: 'product-123',
        variantId: null,
        productName: 'Test Product',
        productSlug: 'test-product',
        productImage: 'https://example.com/image.jpg',
        sku: 'SKU-123',
        quantity: 2,
        price: 100,
        subtotal: 200,
        tax: 40,
        discount: 0,
        total: 240,
        commissionRate: 10,
        commissionAmount: 20,
        vendorPayout: 180,
        attributes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        vendor: mockVendor,
        product: {
          id: 'product-123',
          name: 'Test Product',
          slug: 'test-product',
        },
        variant: null,
      },
    ],
    shippingAddress: mockAddress,
    billingAddress: mockAddress,
    user: {
      id: 'user-123',
      email: 'test@example.com',
      firstName: 'John',
      lastName: 'Doe',
    },
  };

  const mockPrismaService = {
    address: {
      findFirst: jest.fn(),
    },
    cartItem: {
      findMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    order: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    orderStatusHistory: {
      create: jest.fn(),
    },
    product: {
      update: jest.fn(),
    },
    productVariant: {
      update: jest.fn(),
    },
    activityLog: {
      create: jest.fn(),
    },
    vendor: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createOrder', () => {
    const createOrderDto: CreateOrderDto = {
      shippingAddressId: 'address-123',
      billingAddressId: 'address-123',
      paymentMethod: PaymentMethod.STRIPE,
      customerNotes: 'Please ring doorbell',
    };

    it('should successfully create an order', async () => {
      mockPrismaService.address.findFirst
        .mockResolvedValueOnce(mockAddress)
        .mockResolvedValueOnce(mockAddress);
      mockPrismaService.cartItem.findMany.mockResolvedValue([mockCartItem]);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          order: {
            create: jest.fn().mockResolvedValue(mockOrder),
          },
          orderStatusHistory: {
            create: jest.fn().mockResolvedValue({}),
          },
          product: {
            update: jest.fn().mockResolvedValue({}),
          },
          productVariant: {
            update: jest.fn().mockResolvedValue({}),
          },
          cartItem: {
            deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
          },
          activityLog: {
            create: jest.fn().mockResolvedValue({}),
          },
        });
      });

      const result = await service.createOrder('user-123', createOrderDto);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('orderNumber');
      expect(result).toHaveProperty('total');
      expect(mockPrismaService.address.findFirst).toHaveBeenCalledTimes(2);
      expect(mockPrismaService.cartItem.findMany).toHaveBeenCalled();
    });

    it('should use same address for billing if not provided', async () => {
      const dto = {
        ...createOrderDto,
        billingAddressId: undefined,
      };
      mockPrismaService.address.findFirst.mockResolvedValueOnce(mockAddress);
      mockPrismaService.cartItem.findMany.mockResolvedValue([mockCartItem]);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          order: {
            create: jest.fn().mockResolvedValue(mockOrder),
          },
          orderStatusHistory: { create: jest.fn().mockResolvedValue({}) },
          product: { update: jest.fn().mockResolvedValue({}) },
          productVariant: { update: jest.fn().mockResolvedValue({}) },
          cartItem: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
          activityLog: { create: jest.fn().mockResolvedValue({}) },
        });
      });

      await service.createOrder('user-123', dto);

      expect(mockPrismaService.address.findFirst).toHaveBeenCalledTimes(1);
    });

    it('should throw NotFoundException if shipping address not found', async () => {
      mockPrismaService.address.findFirst.mockResolvedValue(null);

      await expect(
        service.createOrder('user-123', createOrderDto),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.createOrder('user-123', createOrderDto),
      ).rejects.toThrow('Shipping address not found');
    });

    it('should throw NotFoundException if billing address not found', async () => {
      mockPrismaService.address.findFirst
        .mockResolvedValueOnce(mockAddress)
        .mockResolvedValueOnce(null);

      await expect(
        service.createOrder('user-123', createOrderDto),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.createOrder('user-123', createOrderDto),
      ).rejects.toThrow('Billing address not found');
    });

    it('should throw BadRequestException if cart is empty', async () => {
      mockPrismaService.address.findFirst
        .mockResolvedValueOnce(mockAddress)
        .mockResolvedValueOnce(mockAddress);
      mockPrismaService.cartItem.findMany.mockResolvedValue([]);

      await expect(
        service.createOrder('user-123', createOrderDto),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.createOrder('user-123', createOrderDto),
      ).rejects.toThrow('Cart is empty');
    });

    it('should throw BadRequestException if product is not active', async () => {
      const inactiveProduct = { ...mockProduct, status: ProductStatus.DRAFT };
      const inactiveCartItem = { ...mockCartItem, product: inactiveProduct };

      mockPrismaService.address.findFirst
        .mockResolvedValueOnce(mockAddress)
        .mockResolvedValueOnce(mockAddress);
      mockPrismaService.cartItem.findMany.mockResolvedValue([inactiveCartItem]);

      await expect(
        service.createOrder('user-123', createOrderDto),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.createOrder('user-123', createOrderDto),
      ).rejects.toThrow('is no longer available');
    });

    it('should throw BadRequestException if insufficient stock', async () => {
      const lowStockProduct = { ...mockProduct, stock: 1 };
      const cartItem = { ...mockCartItem, product: lowStockProduct, quantity: 5 };

      mockPrismaService.address.findFirst
        .mockResolvedValueOnce(mockAddress)
        .mockResolvedValueOnce(mockAddress);
      mockPrismaService.cartItem.findMany.mockResolvedValue([cartItem]);

      await expect(
        service.createOrder('user-123', createOrderDto),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.createOrder('user-123', createOrderDto),
      ).rejects.toThrow('Insufficient stock');
    });

    it('should handle product variants correctly', async () => {
      const productWithVariant = {
        ...mockProduct,
        variants: [mockVariant],
      };
      const cartItemWithVariant = {
        ...mockCartItem,
        variantId: 'variant-123',
        product: productWithVariant,
      };

      mockPrismaService.address.findFirst
        .mockResolvedValueOnce(mockAddress)
        .mockResolvedValueOnce(mockAddress);
      mockPrismaService.cartItem.findMany.mockResolvedValue([cartItemWithVariant]);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          order: { create: jest.fn().mockResolvedValue(mockOrder) },
          orderStatusHistory: { create: jest.fn().mockResolvedValue({}) },
          product: { update: jest.fn().mockResolvedValue({}) },
          productVariant: { update: jest.fn().mockResolvedValue({}) },
          cartItem: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
          activityLog: { create: jest.fn().mockResolvedValue({}) },
        });
      });

      const result = await service.createOrder('user-123', createOrderDto);

      expect(result).toBeDefined();
    });

    it('should throw BadRequestException if variant is unavailable', async () => {
      const unavailableVariant = { ...mockVariant, isAvailable: false };
      const productWithVariant = {
        ...mockProduct,
        variants: [unavailableVariant],
      };
      const cartItem = {
        ...mockCartItem,
        variantId: 'variant-123',
        product: productWithVariant,
      };

      mockPrismaService.address.findFirst
        .mockResolvedValueOnce(mockAddress)
        .mockResolvedValueOnce(mockAddress);
      mockPrismaService.cartItem.findMany.mockResolvedValue([cartItem]);

      await expect(
        service.createOrder('user-123', createOrderDto),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if variant has insufficient stock', async () => {
      const lowStockVariant = { ...mockVariant, stock: 1 };
      const productWithVariant = {
        ...mockProduct,
        variants: [lowStockVariant],
      };
      const cartItem = {
        ...mockCartItem,
        variantId: 'variant-123',
        product: productWithVariant,
        quantity: 5,
      };

      mockPrismaService.address.findFirst
        .mockResolvedValueOnce(mockAddress)
        .mockResolvedValueOnce(mockAddress);
      mockPrismaService.cartItem.findMany.mockResolvedValue([cartItem]);

      await expect(
        service.createOrder('user-123', createOrderDto),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getOrderById', () => {
    it('should return order for customer user', async () => {
      mockPrismaService.order.findFirst.mockResolvedValue(mockOrder);

      const result = await service.getOrderById('order-123', 'user-123', UserRole.CUSTOMER);

      expect(result).toBeDefined();
      expect(result.id).toBe('order-123');
      expect(mockPrismaService.order.findFirst).toHaveBeenCalledWith({
        where: { id: 'order-123', userId: 'user-123' },
        include: expect.any(Object),
      });
    });

    it('should return order for admin user', async () => {
      mockPrismaService.order.findFirst.mockResolvedValue(mockOrder);

      const result = await service.getOrderById('order-123', 'admin-123', UserRole.ADMIN);

      expect(result).toBeDefined();
      expect(mockPrismaService.order.findFirst).toHaveBeenCalledWith({
        where: { id: 'order-123' },
        include: expect.any(Object),
      });
    });

    it('should return order for vendor user with their items', async () => {
      mockPrismaService.vendor.findUnique.mockResolvedValue({ id: 'vendor-123' });
      mockPrismaService.order.findFirst.mockResolvedValue(mockOrder);

      const result = await service.getOrderById('order-123', 'vendor-user-123', UserRole.VENDOR);

      expect(result).toBeDefined();
      expect(mockPrismaService.vendor.findUnique).toHaveBeenCalled();
    });

    it('should throw NotFoundException if vendor not found', async () => {
      mockPrismaService.vendor.findUnique.mockResolvedValue(null);

      await expect(
        service.getOrderById('order-123', 'vendor-user-123', UserRole.VENDOR),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if order not found', async () => {
      mockPrismaService.order.findFirst.mockResolvedValue(null);

      await expect(
        service.getOrderById('order-123', 'user-123', UserRole.CUSTOMER),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getUserOrders', () => {
    it('should return paginated user orders', async () => {
      const query: OrderQueryDto = { page: 1, limit: 10 };
      mockPrismaService.order.findMany.mockResolvedValue([mockOrder]);
      mockPrismaService.order.count.mockResolvedValue(1);

      const result = await service.getUserOrders('user-123', query);

      expect(result).toHaveProperty('orders');
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('page');
      expect(result).toHaveProperty('limit');
      expect(result.orders).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(mockPrismaService.order.findMany).toHaveBeenCalled();
      expect(mockPrismaService.order.count).toHaveBeenCalled();
    });

    it('should filter orders by status', async () => {
      const query: OrderQueryDto = { page: 1, limit: 10, status: OrderStatus.DELIVERED };
      mockPrismaService.order.findMany.mockResolvedValue([mockOrder]);
      mockPrismaService.order.count.mockResolvedValue(1);

      await service.getUserOrders('user-123', query);

      expect(mockPrismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: OrderStatus.DELIVERED,
          }),
        }),
      );
    });

    it('should handle pagination correctly', async () => {
      const query: OrderQueryDto = { page: 2, limit: 5 };
      mockPrismaService.order.findMany.mockResolvedValue([]);
      mockPrismaService.order.count.mockResolvedValue(0);

      const result = await service.getUserOrders('user-123', query);

      expect(mockPrismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 5,
          take: 5,
        }),
      );
      expect(result.page).toBe(2);
      expect(result.limit).toBe(5);
    });
  });

  describe('getVendorOrders', () => {
    it('should return vendor orders', async () => {
      const query: OrderQueryDto = { page: 1, limit: 10 };
      mockPrismaService.vendor.findUnique.mockResolvedValue({ id: 'vendor-123' });
      mockPrismaService.order.findMany.mockResolvedValue([mockOrder]);
      mockPrismaService.order.count.mockResolvedValue(1);

      const result = await service.getVendorOrders('vendor-user-123', query);

      expect(result).toHaveProperty('orders');
      expect(result.total).toBe(1);
      expect(mockPrismaService.vendor.findUnique).toHaveBeenCalled();
      expect(mockPrismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            items: expect.objectContaining({
              some: expect.objectContaining({
                vendorId: 'vendor-123',
              }),
            }),
          }),
        }),
      );
    });

    it('should throw NotFoundException if vendor not found', async () => {
      mockPrismaService.vendor.findUnique.mockResolvedValue(null);

      await expect(
        service.getVendorOrders('vendor-user-123', {}),
      ).rejects.toThrow(NotFoundException);
    });

    it('should filter vendor orders by status', async () => {
      const query: OrderQueryDto = { status: OrderStatus.SHIPPED };
      mockPrismaService.vendor.findUnique.mockResolvedValue({ id: 'vendor-123' });
      mockPrismaService.order.findMany.mockResolvedValue([]);
      mockPrismaService.order.count.mockResolvedValue(0);

      await service.getVendorOrders('vendor-user-123', query);

      expect(mockPrismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: OrderStatus.SHIPPED,
          }),
        }),
      );
    });
  });

  describe('updateOrderStatus', () => {
    const updateDto: UpdateOrderStatusDto = {
      status: OrderStatus.PROCESSING,
      notes: 'Order is being processed',
    };

    it('should update order status for admin', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          order: { update: jest.fn().mockResolvedValue(mockOrder) },
          orderStatusHistory: { create: jest.fn().mockResolvedValue({}) },
          product: { update: jest.fn().mockResolvedValue({}) },
          productVariant: { update: jest.fn().mockResolvedValue({}) },
          activityLog: { create: jest.fn().mockResolvedValue({}) },
        });
      });

      const result = await service.updateOrderStatus(
        'order-123',
        'admin-123',
        UserRole.ADMIN,
        updateDto,
      );

      expect(result).toBeDefined();
      expect(mockPrismaService.order.findUnique).toHaveBeenCalled();
    });

    it('should allow customer to cancel pending order', async () => {
      const cancelDto: UpdateOrderStatusDto = {
        status: OrderStatus.CANCELLED,
        notes: 'Changed my mind',
      };
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          order: { update: jest.fn().mockResolvedValue(mockOrder) },
          orderStatusHistory: { create: jest.fn().mockResolvedValue({}) },
          product: { update: jest.fn().mockResolvedValue({}) },
          productVariant: { update: jest.fn().mockResolvedValue({}) },
          activityLog: { create: jest.fn().mockResolvedValue({}) },
        });
      });

      const result = await service.updateOrderStatus(
        'order-123',
        'user-123',
        UserRole.CUSTOMER,
        cancelDto,
      );

      expect(result).toBeDefined();
    });

    it('should throw ForbiddenException if customer tries to update other users order', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);

      await expect(
        service.updateOrderStatus('order-123', 'other-user', UserRole.CUSTOMER, updateDto),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException if customer tries non-cancel status', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);

      await expect(
        service.updateOrderStatus(
          'order-123',
          'user-123',
          UserRole.CUSTOMER,
          { status: OrderStatus.SHIPPED },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if order cannot be cancelled', async () => {
      const shippedOrder = { ...mockOrder, status: OrderStatus.SHIPPED };
      mockPrismaService.order.findUnique.mockResolvedValue(shippedOrder);

      await expect(
        service.updateOrderStatus(
          'order-123',
          'user-123',
          UserRole.CUSTOMER,
          { status: OrderStatus.CANCELLED },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should allow vendor to update their order items', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);
      mockPrismaService.vendor.findUnique.mockResolvedValue({ id: 'vendor-123' });
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          order: { update: jest.fn().mockResolvedValue(mockOrder) },
          orderStatusHistory: { create: jest.fn().mockResolvedValue({}) },
          product: { update: jest.fn().mockResolvedValue({}) },
          productVariant: { update: jest.fn().mockResolvedValue({}) },
          activityLog: { create: jest.fn().mockResolvedValue({}) },
        });
      });

      const result = await service.updateOrderStatus(
        'order-123',
        'vendor-user-123',
        UserRole.VENDOR,
        updateDto,
      );

      expect(result).toBeDefined();
    });

    it('should throw ForbiddenException if vendor tries to update order without their items', async () => {
      const orderWithoutVendor = {
        ...mockOrder,
        items: [{ ...mockOrder.items[0], vendorId: 'other-vendor' }],
      };
      mockPrismaService.order.findUnique.mockResolvedValue(orderWithoutVendor);
      mockPrismaService.vendor.findUnique.mockResolvedValue({ id: 'vendor-123' });

      await expect(
        service.updateOrderStatus('order-123', 'vendor-user-123', UserRole.VENDOR, updateDto),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException if order not found', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(null);

      await expect(
        service.updateOrderStatus('order-123', 'user-123', UserRole.ADMIN, updateDto),
      ).rejects.toThrow(NotFoundException);
    });

    it('should restore stock when order is cancelled', async () => {
      const cancelDto: UpdateOrderStatusDto = {
        status: OrderStatus.CANCELLED,
      };
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);
      
      const mockTx = {
        order: { update: jest.fn().mockResolvedValue(mockOrder) },
        orderStatusHistory: { create: jest.fn().mockResolvedValue({}) },
        product: { update: jest.fn() },
        productVariant: { update: jest.fn() },
        activityLog: { create: jest.fn().mockResolvedValue({}) },
      };
      
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback(mockTx);
      });

      await service.updateOrderStatus('order-123', 'admin-123', UserRole.ADMIN, cancelDto);

      expect(mockTx.product.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            stock: expect.objectContaining({
              increment: expect.any(Number),
            }),
          }),
        }),
      );
    });
  });

  describe('cancelOrder', () => {
    it('should cancel order with reason', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          order: { update: jest.fn().mockResolvedValue(mockOrder) },
          orderStatusHistory: { create: jest.fn().mockResolvedValue({}) },
          product: { update: jest.fn().mockResolvedValue({}) },
          productVariant: { update: jest.fn().mockResolvedValue({}) },
          activityLog: { create: jest.fn().mockResolvedValue({}) },
        });
      });

      const result = await service.cancelOrder('order-123', 'user-123', 'No longer needed');

      expect(result).toBeDefined();
      expect(mockPrismaService.order.findUnique).toHaveBeenCalled();
    });
  });

  describe('getAllOrders', () => {
    it('should return all orders for admin', async () => {
      const query: OrderQueryDto = { page: 1, limit: 10 };
      mockPrismaService.order.findMany.mockResolvedValue([mockOrder]);
      mockPrismaService.order.count.mockResolvedValue(1);

      const result = await service.getAllOrders(query);

      expect(result).toHaveProperty('orders');
      expect(result).toHaveProperty('total');
      expect(result.total).toBe(1);
      expect(mockPrismaService.order.findMany).toHaveBeenCalled();
    });

    it('should filter all orders by status', async () => {
      const query: OrderQueryDto = { status: OrderStatus.PENDING };
      mockPrismaService.order.findMany.mockResolvedValue([]);
      mockPrismaService.order.count.mockResolvedValue(0);

      await service.getAllOrders(query);

      expect(mockPrismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: OrderStatus.PENDING,
          }),
        }),
      );
    });
  });
});
