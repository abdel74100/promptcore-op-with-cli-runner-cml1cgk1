import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CouponType, CouponStatus, Prisma } from '@prisma/client';
import {
  CreateCouponDto,
  UpdateCouponDto,
  ValidateCouponDto,
  CouponResponseDto,
  CouponValidationResponseDto,
  QueryCouponsDto,
  PaginatedCouponsResponseDto,
} from './dto';

@Injectable()
export class CouponsService {
  private readonly logger = new Logger(CouponsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new coupon
   */
  async create(createCouponDto: CreateCouponDto): Promise<CouponResponseDto> {
    const {
      code,
      type,
      value,
      maxUses,
      maxUsesPerUser,
      minPurchaseAmount,
      maxDiscountAmount,
      applicableCategories,
      applicableProducts,
      applicableVendors,
      validFrom,
      validUntil,
      description,
      internalNotes,
    } = createCouponDto;

    const existingCoupon = await this.prisma.coupon.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (existingCoupon) {
      throw new ConflictException('Coupon code already exists');
    }

    if (type === CouponType.PERCENTAGE && (value < 0 || value > 100)) {
      throw new BadRequestException('Percentage value must be between 0 and 100');
    }

    if (type === CouponType.FIXED && value <= 0) {
      throw new BadRequestException('Fixed discount value must be greater than 0');
    }

    if (validUntil && new Date(validUntil) <= new Date(validFrom)) {
      throw new BadRequestException('Valid until date must be after valid from date');
    }

    const coupon = await this.prisma.coupon.create({
      data: {
        code: code.toUpperCase(),
        type,
        value,
        maxUses,
        maxUsesPerUser: maxUsesPerUser || 1,
        minPurchaseAmount,
        maxDiscountAmount,
        applicableCategories: applicableCategories || [],
        applicableProducts: applicableProducts || [],
        applicableVendors: applicableVendors || [],
        validFrom: new Date(validFrom),
        validUntil: validUntil ? new Date(validUntil) : null,
        description,
        internalNotes,
      },
    });

    this.logger.log(`Created coupon: ${coupon.code}`);

    return this.mapToResponseDto(coupon);
  }

  /**
   * Find all coupons with pagination and filters
   */
  async findAll(
    queryDto: QueryCouponsDto,
  ): Promise<PaginatedCouponsResponseDto> {
    const {
      page = 1,
      limit = 20,
      status,
      type,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = queryDto;

    const skip = (page - 1) * limit;

    const where: Prisma.CouponWhereInput = {};

    if (status) {
      where.status = status;
    }

    if (type) {
      where.type = type;
    }

    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [coupons, total] = await Promise.all([
      this.prisma.coupon.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.coupon.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data: coupons.map((coupon) => this.mapToResponseDto(coupon)),
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Find one coupon by ID
   */
  async findOne(id: string): Promise<CouponResponseDto> {
    const coupon = await this.prisma.coupon.findUnique({
      where: { id },
    });

    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }

    return this.mapToResponseDto(coupon);
  }

  /**
   * Find coupon by code
   */
  async findByCode(code: string): Promise<CouponResponseDto> {
    const coupon = await this.prisma.coupon.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }

    return this.mapToResponseDto(coupon);
  }

  /**
   * Update a coupon
   */
  async update(
    id: string,
    updateCouponDto: UpdateCouponDto,
  ): Promise<CouponResponseDto> {
    const existingCoupon = await this.prisma.coupon.findUnique({
      where: { id },
    });

    if (!existingCoupon) {
      throw new NotFoundException('Coupon not found');
    }

    if (updateCouponDto.code && updateCouponDto.code !== existingCoupon.code) {
      const codeExists = await this.prisma.coupon.findUnique({
        where: { code: updateCouponDto.code.toUpperCase() },
      });

      if (codeExists) {
        throw new ConflictException('Coupon code already exists');
      }
    }

    const type = updateCouponDto.type || existingCoupon.type;
    const value = updateCouponDto.value ?? existingCoupon.value;

    if (type === CouponType.PERCENTAGE && (value < 0 || value > 100)) {
      throw new BadRequestException('Percentage value must be between 0 and 100');
    }

    if (type === CouponType.FIXED && value <= 0) {
      throw new BadRequestException('Fixed discount value must be greater than 0');
    }

    if (updateCouponDto.validUntil && updateCouponDto.validFrom) {
      if (new Date(updateCouponDto.validUntil) <= new Date(updateCouponDto.validFrom)) {
        throw new BadRequestException('Valid until date must be after valid from date');
      }
    }

    const updateData: Prisma.CouponUpdateInput = {};

    if (updateCouponDto.code) {
      updateData.code = updateCouponDto.code.toUpperCase();
    }
    if (updateCouponDto.type !== undefined) {
      updateData.type = updateCouponDto.type;
    }
    if (updateCouponDto.value !== undefined) {
      updateData.value = updateCouponDto.value;
    }
    if (updateCouponDto.status !== undefined) {
      updateData.status = updateCouponDto.status;
    }
    if (updateCouponDto.maxUses !== undefined) {
      updateData.maxUses = updateCouponDto.maxUses;
    }
    if (updateCouponDto.maxUsesPerUser !== undefined) {
      updateData.maxUsesPerUser = updateCouponDto.maxUsesPerUser;
    }
    if (updateCouponDto.minPurchaseAmount !== undefined) {
      updateData.minPurchaseAmount = updateCouponDto.minPurchaseAmount;
    }
    if (updateCouponDto.maxDiscountAmount !== undefined) {
      updateData.maxDiscountAmount = updateCouponDto.maxDiscountAmount;
    }
    if (updateCouponDto.applicableCategories !== undefined) {
      updateData.applicableCategories = updateCouponDto.applicableCategories;
    }
    if (updateCouponDto.applicableProducts !== undefined) {
      updateData.applicableProducts = updateCouponDto.applicableProducts;
    }
    if (updateCouponDto.applicableVendors !== undefined) {
      updateData.applicableVendors = updateCouponDto.applicableVendors;
    }
    if (updateCouponDto.validFrom !== undefined) {
      updateData.validFrom = new Date(updateCouponDto.validFrom);
    }
    if (updateCouponDto.validUntil !== undefined) {
      updateData.validUntil = updateCouponDto.validUntil
        ? new Date(updateCouponDto.validUntil)
        : null;
    }
    if (updateCouponDto.description !== undefined) {
      updateData.description = updateCouponDto.description;
    }
    if (updateCouponDto.internalNotes !== undefined) {
      updateData.internalNotes = updateCouponDto.internalNotes;
    }

    const coupon = await this.prisma.coupon.update({
      where: { id },
      data: updateData,
    });

    this.logger.log(`Updated coupon: ${coupon.code}`);

    return this.mapToResponseDto(coupon);
  }

  /**
   * Delete a coupon (soft delete by setting status to EXPIRED)
   */
  async remove(id: string): Promise<void> {
    const coupon = await this.prisma.coupon.findUnique({
      where: { id },
    });

    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }

    await this.prisma.coupon.update({
      where: { id },
      data: { status: CouponStatus.EXPIRED },
    });

    this.logger.log(`Deleted (expired) coupon: ${coupon.code}`);
  }

  /**
   * Validate coupon and calculate discount
   */
  async validate(
    userId: string,
    validateCouponDto: ValidateCouponDto,
  ): Promise<CouponValidationResponseDto> {
    const { code, cartTotal, cartItems } = validateCouponDto;

    const coupon = await this.prisma.coupon.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!coupon) {
      return {
        valid: false,
        error: 'Coupon code not found',
      };
    }

    if (coupon.status !== CouponStatus.ACTIVE) {
      return {
        valid: false,
        error: 'Coupon is not active',
      };
    }

    const now = new Date();

    if (now < coupon.validFrom) {
      return {
        valid: false,
        error: 'Coupon is not yet valid',
      };
    }

    if (coupon.validUntil && now > coupon.validUntil) {
      return {
        valid: false,
        error: 'Coupon has expired',
      };
    }

    if (coupon.maxUses && coupon.currentUses >= coupon.maxUses) {
      return {
        valid: false,
        error: 'Coupon has reached its maximum usage limit',
      };
    }

    const userUsageCount = await this.prisma.order.count({
      where: {
        userId,
        couponCode: coupon.code,
        status: {
          notIn: ['CANCELLED', 'FAILED'],
        },
      },
    });

    if (coupon.maxUsesPerUser && userUsageCount >= coupon.maxUsesPerUser) {
      return {
        valid: false,
        error: 'You have already used this coupon the maximum number of times',
      };
    }

    if (coupon.minPurchaseAmount && cartTotal < coupon.minPurchaseAmount) {
      return {
        valid: false,
        error: `Minimum purchase amount of €${coupon.minPurchaseAmount.toFixed(2)} required`,
      };
    }

    if (cartItems && cartItems.length > 0) {
      const applicableItems = await this.filterApplicableItems(coupon, cartItems);

      if (applicableItems.length === 0) {
        return {
          valid: false,
          error: 'Coupon is not applicable to any items in your cart',
        };
      }

      const applicableTotal = applicableItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      );

      const discount = this.calculateDiscount(
        coupon,
        applicableTotal,
      );

      return {
        valid: true,
        coupon: this.mapToResponseDto(coupon),
        discountAmount: discount,
        applicableItems: applicableItems.map((item) => item.productId),
      };
    }

    const discount = this.calculateDiscount(coupon, cartTotal);

    return {
      valid: true,
      coupon: this.mapToResponseDto(coupon),
      discountAmount: discount,
    };
  }

  /**
   * Apply coupon to order (increment usage count)
   */
  async applyCoupon(couponCode: string): Promise<void> {
    const coupon = await this.prisma.coupon.findUnique({
      where: { code: couponCode.toUpperCase() },
    });

    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }

    await this.prisma.coupon.update({
      where: { id: coupon.id },
      data: {
        currentUses: {
          increment: 1,
        },
      },
    });

    this.logger.log(`Applied coupon ${couponCode}, usage count: ${coupon.currentUses + 1}`);
  }

  /**
   * Revert coupon application (decrement usage count)
   */
  async revertCoupon(couponCode: string): Promise<void> {
    const coupon = await this.prisma.coupon.findUnique({
      where: { code: couponCode.toUpperCase() },
    });

    if (!coupon) {
      this.logger.warn(`Attempted to revert non-existent coupon: ${couponCode}`);
      return;
    }

    if (coupon.currentUses > 0) {
      await this.prisma.coupon.update({
        where: { id: coupon.id },
        data: {
          currentUses: {
            decrement: 1,
          },
        },
      });

      this.logger.log(`Reverted coupon ${couponCode}, usage count: ${coupon.currentUses - 1}`);
    }
  }

  /**
   * Get coupon usage statistics
   */
  async getUsageStats(id: string) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { id },
    });

    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }

    const orders = await this.prisma.order.findMany({
      where: {
        couponCode: coupon.code,
        status: {
          notIn: ['CANCELLED', 'FAILED'],
        },
      },
      select: {
        id: true,
        userId: true,
        total: true,
        discount: true,
        createdAt: true,
      },
    });

    const uniqueUsers = new Set(orders.map((order) => order.userId)).size;
    const totalDiscount = orders.reduce((sum, order) => sum + (order.discount || 0), 0);
    const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);

    return {
      coupon: this.mapToResponseDto(coupon),
      totalUses: coupon.currentUses,
      uniqueUsers,
      totalDiscount,
      totalRevenue,
      recentOrders: orders.slice(0, 10).map((order) => ({
        orderId: order.id,
        userId: order.userId,
        total: order.total,
        discount: order.discount,
        createdAt: order.createdAt,
      })),
    };
  }

  /**
   * Deactivate expired coupons
   */
  async deactivateExpiredCoupons(): Promise<number> {
    const now = new Date();

    const result = await this.prisma.coupon.updateMany({
      where: {
        status: CouponStatus.ACTIVE,
        validUntil: {
          not: null,
          lt: now,
        },
      },
      data: {
        status: CouponStatus.EXPIRED,
      },
    });

    this.logger.log(`Deactivated ${result.count} expired coupons`);

    return result.count;
  }

  /**
   * Calculate discount amount based on coupon type
   */
  private calculateDiscount(coupon: any, amount: number): number {
    let discount = 0;

    if (coupon.type === CouponType.PERCENTAGE) {
      discount = (amount * coupon.value) / 100;

      if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
        discount = coupon.maxDiscountAmount;
      }
    } else if (coupon.type === CouponType.FIXED) {
      discount = Math.min(coupon.value, amount);
    }

    return Math.round(discount * 100) / 100;
  }

  /**
   * Filter cart items that are applicable for the coupon
   */
  private async filterApplicableItems(
    coupon: any,
    cartItems: Array<{ productId: string; categoryId?: string; vendorId?: string; price: number; quantity: number }>,
  ): Promise<Array<{ productId: string; categoryId?: string; vendorId?: string; price: number; quantity: number }>> {
    const hasProductRestriction = coupon.applicableProducts.length > 0;
    const hasCategoryRestriction = coupon.applicableCategories.length > 0;
    const hasVendorRestriction = coupon.applicableVendors.length > 0;

    if (!hasProductRestriction && !hasCategoryRestriction && !hasVendorRestriction) {
      return cartItems;
    }

    const productIds = cartItems.map((item) => item.productId);
    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
      },
      select: {
        id: true,
        categoryId: true,
        vendorId: true,
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    return cartItems.filter((item) => {
      const product = productMap.get(item.productId);
      if (!product) return false;

      if (hasProductRestriction && !coupon.applicableProducts.includes(item.productId)) {
        return false;
      }

      if (hasCategoryRestriction && !coupon.applicableCategories.includes(product.categoryId)) {
        return false;
      }

      if (hasVendorRestriction && !coupon.applicableVendors.includes(product.vendorId)) {
        return false;
      }

      return true;
    });
  }

  /**
   * Map Coupon entity to response DTO
   */
  private mapToResponseDto(coupon: any): CouponResponseDto {
    return {
      id: coupon.id,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      status: coupon.status,
      maxUses: coupon.maxUses,
      maxUsesPerUser: coupon.maxUsesPerUser,
      currentUses: coupon.currentUses,
      minPurchaseAmount: coupon.minPurchaseAmount,
      maxDiscountAmount: coupon.maxDiscountAmount,
      applicableCategories: coupon.applicableCategories,
      applicableProducts: coupon.applicableProducts,
      applicableVendors: coupon.applicableVendors,
      validFrom: coupon.validFrom,
      validUntil: coupon.validUntil,
      description: coupon.description,
      createdAt: coupon.createdAt,
      updatedAt: coupon.updatedAt,
    };
  }
}
