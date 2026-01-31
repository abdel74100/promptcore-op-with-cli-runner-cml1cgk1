import { Test, TestingModule } from '@nestjs/testing';
import { CouponsService } from './coupons.service';
import { PrismaService } from '../prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CouponType, CouponStatus } from '@prisma/client';

describe('CouponsService', () => {
  let service: CouponsService;
  let prisma: PrismaService;

  const mockPrismaService = {
    coupon: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CouponsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<CouponsService>(CouponsService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a coupon successfully', async () => {
      const createDto = {
        code: 'SAVE10',
        type: CouponType.PERCENTAGE,
        value: 10,
        validFrom: new Date(),
        validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        maxUsesPerUser: 1,
      };

      const mockCoupon = {
        id: 'coupon_123',
        ...createDto,
        status: CouponStatus.ACTIVE,
        currentUses: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.coupon.findFirst.mockResolvedValue(null);
      mockPrismaService.coupon.create.mockResolvedValue(mockCoupon);

      const result = await service.create(createDto);

      expect(result).toEqual(mockCoupon);
      expect(mockPrismaService.coupon.findFirst).toHaveBeenCalledWith({
        where: { code: createDto.code.toUpperCase() },
      });
    });

    it('should throw error if coupon code already exists', async () => {
      const createDto = {
        code: 'SAVE10',
        type: CouponType.PERCENTAGE,
        value: 10,
        validFrom: new Date(),
      };

      mockPrismaService.coupon.findFirst.mockResolvedValue({ id: 'existing' });

      await expect(service.create(createDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw error for invalid percentage value', async () => {
      const createDto = {
        code: 'SAVE150',
        type: CouponType.PERCENTAGE,
        value: 150,
        validFrom: new Date(),
      };

      mockPrismaService.coupon.findFirst.mockResolvedValue(null);

      await expect(service.create(createDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('validateCoupon', () => {
    const validCoupon = {
      id: 'coupon_123',
      code: 'SAVE10',
      type: CouponType.PERCENTAGE,
      value: 10,
      status: CouponStatus.ACTIVE,
      validFrom: new Date(Date.now() - 24 * 60 * 60 * 1000),
      validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      maxUses: 100,
      maxUsesPerUser: 1,
      currentUses: 50,
      minPurchaseAmount: 50,
      maxDiscountAmount: 100,
      applicableCategories: [],
      applicableProducts: [],
      applicableVendors: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('should validate a coupon successfully', async () => {
      const validateDto = {
        code: 'SAVE10',
        userId: 'user_123',
        cartItems: [
          {
            productId: 'product_1',
            categoryId: 'cat_1',
            vendorId: 'vendor_1',
            price: 100,
            quantity: 1,
          },
        ],
      };

      mockPrismaService.coupon.findFirst.mockResolvedValue(validCoupon);
      mockPrismaService.coupon.count.mockResolvedValue(0);

      const result = await service.validateCoupon(validateDto);

      expect(result.valid).toBe(true);
      expect(result.discount).toBe(10);
    });

    it('should reject inactive coupon', async () => {
      const validateDto = {
        code: 'EXPIRED',
        userId: 'user_123',
        cartItems: [],
      };

      mockPrismaService.coupon.findFirst.mockResolvedValue({
        ...validCoupon,
        status: CouponStatus.INACTIVE,
      });

      const result = await service.validateCoupon(validateDto);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('not active');
    });

    it('should reject expired coupon', async () => {
      const validateDto = {
        code: 'EXPIRED',
        userId: 'user_123',
        cartItems: [],
      };

      mockPrismaService.coupon.findFirst.mockResolvedValue({
        ...validCoupon,
        validUntil: new Date(Date.now() - 24 * 60 * 60 * 1000),
      });

      const result = await service.validateCoupon(validateDto);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('expired');
    });

    it('should reject if minimum purchase amount not met', async () => {
      const validateDto = {
        code: 'SAVE10',
        userId: 'user_123',
        cartItems: [
          {
            productId: 'product_1',
            categoryId: 'cat_1',
            vendorId: 'vendor_1',
            price: 30,
            quantity: 1,
          },
        ],
      };

      mockPrismaService.coupon.findFirst.mockResolvedValue({
        ...validCoupon,
        minPurchaseAmount: 50,
      });

      const result = await service.validateCoupon(validateDto);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('Minimum purchase');
    });

    it('should apply maximum discount for percentage coupons', async () => {
      const validateDto = {
        code: 'SAVE10',
        userId: 'user_123',
        cartItems: [
          {
            productId: 'product_1',
            categoryId: 'cat_1',
            vendorId: 'vendor_1',
            price: 2000,
            quantity: 1,
          },
        ],
      };

      mockPrismaService.coupon.findFirst.mockResolvedValue({
        ...validCoupon,
        type: CouponType.PERCENTAGE,
        value: 10,
        maxDiscountAmount: 100,
      });
      mockPrismaService.coupon.count.mockResolvedValue(0);

      const result = await service.validateCoupon(validateDto);

      expect(result.valid).toBe(true);
      expect(result.discount).toBe(100);
    });
  });

  describe('findAll', () => {
    it('should return paginated coupons', async () => {
      const mockCoupons = [
        {
          id: 'coupon_1',
          code: 'SAVE10',
          type: CouponType.PERCENTAGE,
          value: 10,
          status: CouponStatus.ACTIVE,
        },
        {
          id: 'coupon_2',
          code: 'SAVE20',
          type: CouponType.FIXED,
          value: 20,
          status: CouponStatus.ACTIVE,
        },
      ];

      mockPrismaService.coupon.findMany.mockResolvedValue(mockCoupons);
      mockPrismaService.coupon.count.mockResolvedValue(2);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual(mockCoupons);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
    });
  });

  describe('deactivate', () => {
    it('should deactivate a coupon', async () => {
      const couponId = 'coupon_123';
      const mockCoupon = {
        id: couponId,
        code: 'SAVE10',
        status: CouponStatus.ACTIVE,
      };

      mockPrismaService.coupon.findUnique.mockResolvedValue(mockCoupon);
      mockPrismaService.coupon.update.mockResolvedValue({
        ...mockCoupon,
        status: CouponStatus.INACTIVE,
      });

      const result = await service.deactivate(couponId);

      expect(result.status).toBe(CouponStatus.INACTIVE);
      expect(mockPrismaService.coupon.update).toHaveBeenCalledWith({
        where: { id: couponId },
        data: { status: CouponStatus.INACTIVE },
      });
    });
  });
});
