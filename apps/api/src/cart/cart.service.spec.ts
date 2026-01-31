import { Test, TestingModule } from '@nestjs/testing';
import { CartService } from './cart.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { ProductStatus, VendorStatus } from '@prisma/client';

describe('CartService', () => {
  let service: CartService;
  let prisma: PrismaService;

  const mockPrismaService = {
    cart: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    cartItem: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
    },
    product: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    $transaction: jest.fn((callback) => callback(mockPrismaService)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<CartService>(CartService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getCart', () => {
    it('should return empty cart when no items exist', async () => {
      mockPrismaService.cart.findUnique.mockResolvedValue({
        id: 'cart1',
        userId: 'user1',
        items: [],
      });

      const result = await service.getCart('user1');

      expect(result.vendors).toEqual([]);
      expect(result.totalItems).toBe(0);
      expect(result.totalQuantity).toBe(0);
      expect(result.subtotal).toBe(0);
    });

    it('should return cart with items grouped by vendor', async () => {
      const mockCart = {
        id: 'cart1',
        userId: 'user1',
        items: [
          {
            id: 'item1',
            cartId: 'cart1',
            productId: 'prod1',
            variantId: null,
            quantity: 2,
            price: 10,
            product: {
              id: 'prod1',
              name: 'Product 1',
              slug: 'product-1',
              price: 10,
              compareAtPrice: 15,
              stock: 100,
              status: ProductStatus.ACTIVE,
              vendorId: 'vendor1',
              vendor: {
                id: 'vendor1',
                businessName: 'Vendor One',
                slug: 'vendor-one',
                logo: 'logo1.jpg',
                status: VendorStatus.ACTIVE,
              },
              images: [{ url: 'image1.jpg', isPrimary: true }],
              variants: [],
            },
          },
        ],
      };

      mockPrismaService.cart.findUnique.mockResolvedValue(mockCart);

      const result = await service.getCart('user1');

      expect(result.vendors).toHaveLength(1);
      expect(result.vendors[0].vendorName).toBe('Vendor One');
      expect(result.vendors[0].items).toHaveLength(1);
      expect(result.totalItems).toBe(1);
      expect(result.totalQuantity).toBe(2);
    });
  });

  describe('addToCart', () => {
    it('should create a new cart if user does not have one', async () => {
      const mockProduct = {
        id: 'prod1',
        name: 'Product 1',
        slug: 'product-1',
        price: 10,
        stock: 100,
        status: ProductStatus.ACTIVE,
        vendorId: 'vendor1',
        vendor: {
          id: 'vendor1',
          status: VendorStatus.ACTIVE,
        },
        variants: [],
      };

      mockPrismaService.cart.findUnique.mockResolvedValue(null);
      mockPrismaService.product.findUnique.mockResolvedValue(mockProduct);
      mockPrismaService.cart.create.mockResolvedValue({
        id: 'cart1',
        userId: 'user1',
        items: [],
      });
      mockPrismaService.cartItem.findUnique.mockResolvedValue(null);

      await service.addToCart('user1', {
        productId: 'prod1',
        quantity: 2,
      });

      expect(mockPrismaService.cart.create).toHaveBeenCalledWith({
        data: { userId: 'user1' },
      });
    });

    it('should throw NotFoundException if product does not exist', async () => {
      mockPrismaService.product.findUnique.mockResolvedValue(null);
      mockPrismaService.cart.findUnique.mockResolvedValue({
        id: 'cart1',
        userId: 'user1',
      });

      await expect(
        service.addToCart('user1', {
          productId: 'prod1',
          quantity: 2,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if product is not active', async () => {
      const mockProduct = {
        id: 'prod1',
        status: ProductStatus.INACTIVE,
        vendor: { status: VendorStatus.ACTIVE },
      };

      mockPrismaService.product.findUnique.mockResolvedValue(mockProduct);
      mockPrismaService.cart.findUnique.mockResolvedValue({
        id: 'cart1',
        userId: 'user1',
      });

      await expect(
        service.addToCart('user1', {
          productId: 'prod1',
          quantity: 2,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if insufficient stock', async () => {
      const mockProduct = {
        id: 'prod1',
        price: 10,
        stock: 1,
        status: ProductStatus.ACTIVE,
        vendor: { id: 'vendor1', status: VendorStatus.ACTIVE },
        variants: [],
      };

      mockPrismaService.product.findUnique.mockResolvedValue(mockProduct);
      mockPrismaService.cart.findUnique.mockResolvedValue({
        id: 'cart1',
        userId: 'user1',
      });

      await expect(
        service.addToCart('user1', {
          productId: 'prod1',
          quantity: 5,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should update quantity if item already in cart', async () => {
      const mockProduct = {
        id: 'prod1',
        price: 10,
        stock: 100,
        status: ProductStatus.ACTIVE,
        vendor: { id: 'vendor1', status: VendorStatus.ACTIVE },
        variants: [],
      };

      const existingCartItem = {
        id: 'item1',
        cartId: 'cart1',
        productId: 'prod1',
        variantId: null,
        quantity: 2,
        price: 10,
      };

      mockPrismaService.cart.findUnique.mockResolvedValue({
        id: 'cart1',
        userId: 'user1',
      });
      mockPrismaService.product.findUnique.mockResolvedValue(mockProduct);
      mockPrismaService.cartItem.findUnique.mockResolvedValue(existingCartItem);

      await service.addToCart('user1', {
        productId: 'prod1',
        quantity: 3,
      });

      expect(mockPrismaService.cartItem.update).toHaveBeenCalledWith({
        where: { id: 'item1' },
        data: { quantity: 5 },
      });
    });
  });

  describe('updateCartItem', () => {
    it('should update cart item quantity', async () => {
      const mockCartItem = {
        id: 'item1',
        cartId: 'cart1',
        productId: 'prod1',
        variantId: null,
        quantity: 2,
        price: 10,
        cart: { userId: 'user1' },
        product: {
          stock: 100,
          variants: [],
        },
      };

      mockPrismaService.cartItem.findFirst.mockResolvedValue(mockCartItem);

      await service.updateCartItem('user1', 'item1', { quantity: 5 });

      expect(mockPrismaService.cartItem.update).toHaveBeenCalledWith({
        where: { id: 'item1' },
        data: { quantity: 5 },
      });
    });

    it('should throw NotFoundException if cart item does not exist', async () => {
      mockPrismaService.cartItem.findFirst.mockResolvedValue(null);

      await expect(
        service.updateCartItem('user1', 'item1', { quantity: 5 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if insufficient stock', async () => {
      const mockCartItem = {
        id: 'item1',
        cartId: 'cart1',
        productId: 'prod1',
        variantId: null,
        quantity: 2,
        price: 10,
        cart: { userId: 'user1' },
        product: {
          stock: 3,
          variants: [],
        },
      };

      mockPrismaService.cartItem.findFirst.mockResolvedValue(mockCartItem);

      await expect(
        service.updateCartItem('user1', 'item1', { quantity: 10 }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('removeFromCart', () => {
    it('should remove item from cart', async () => {
      const mockCartItem = {
        id: 'item1',
        cartId: 'cart1',
        cart: { userId: 'user1' },
      };

      mockPrismaService.cartItem.findFirst.mockResolvedValue(mockCartItem);

      await service.removeFromCart('user1', 'item1');

      expect(mockPrismaService.cartItem.delete).toHaveBeenCalledWith({
        where: { id: 'item1' },
      });
    });

    it('should throw NotFoundException if cart item does not exist', async () => {
      mockPrismaService.cartItem.findFirst.mockResolvedValue(null);

      await expect(
        service.removeFromCart('user1', 'item1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('clearCart', () => {
    it('should delete all items from user cart', async () => {
      mockPrismaService.cart.findUnique.mockResolvedValue({
        id: 'cart1',
        userId: 'user1',
      });
      mockPrismaService.cartItem.deleteMany.mockResolvedValue({ count: 3 });

      await service.clearCart('user1');

      expect(mockPrismaService.cartItem.deleteMany).toHaveBeenCalledWith({
        where: { cartId: 'cart1' },
      });
    });
  });

  describe('validateCart', () => {
    it('should return valid cart with no errors', async () => {
      const mockCart = {
        id: 'cart1',
        userId: 'user1',
        items: [
          {
            id: 'item1',
            productId: 'prod1',
            variantId: null,
            quantity: 2,
            price: 10,
            product: {
              id: 'prod1',
              price: 10,
              stock: 100,
              status: ProductStatus.ACTIVE,
              vendor: { status: VendorStatus.ACTIVE },
              variants: [],
            },
          },
        ],
      };

      mockPrismaService.cart.findUnique.mockResolvedValue(mockCart);

      const result = await service.validateCart('user1');

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return errors for unavailable products', async () => {
      const mockCart = {
        id: 'cart1',
        userId: 'user1',
        items: [
          {
            id: 'item1',
            productId: 'prod1',
            variantId: null,
            quantity: 2,
            price: 10,
            product: {
              id: 'prod1',
              name: 'Product 1',
              price: 10,
              stock: 100,
              status: ProductStatus.INACTIVE,
              vendor: { status: VendorStatus.ACTIVE },
              variants: [],
            },
          },
        ],
      };

      mockPrismaService.cart.findUnique.mockResolvedValue(mockCart);

      const result = await service.validateCart('user1');

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('mergeGuestCart', () => {
    it('should merge guest cart items with user cart', async () => {
      const mockProduct = {
        id: 'prod1',
        price: 10,
        stock: 100,
        status: ProductStatus.ACTIVE,
        vendor: { id: 'vendor1', status: VendorStatus.ACTIVE },
        variants: [],
      };

      mockPrismaService.cart.findUnique.mockResolvedValue({
        id: 'cart1',
        userId: 'user1',
        items: [],
      });
      mockPrismaService.product.findUnique.mockResolvedValue(mockProduct);
      mockPrismaService.cartItem.findUnique.mockResolvedValue(null);

      await service.mergeGuestCart('user1', [
        { productId: 'prod1', quantity: 2 },
      ]);

      expect(mockPrismaService.cartItem.create).toHaveBeenCalled();
    });
  });
});
