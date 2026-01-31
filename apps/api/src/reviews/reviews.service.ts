import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Review, ReviewStatus, Prisma, UserRole, OrderStatus } from '@prisma/client';
import {
  CreateReviewDto,
  UpdateReviewDto,
  ModerateReviewDto,
  QueryReviewsDto,
  ReviewStatsDto,
} from './dto';

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new review
   */
  async create(userId: string, createReviewDto: CreateReviewDto): Promise<Review> {
    const { productId, rating, title, comment, images } = createReviewDto;

    // Verify product exists
    const product = await this.prisma.product.findUnique({
      where: { id: productId, deletedAt: null },
      include: { vendor: true },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${productId} not found`);
    }

    // Check if user already reviewed this product
    const existingReview = await this.prisma.review.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
    });

    if (existingReview) {
      throw new ConflictException('You have already reviewed this product');
    }

    // Check if user purchased this product
    const hasPurchased = await this.checkVerifiedPurchase(userId, productId);

    // Create review
    const review = await this.prisma.review.create({
      data: {
        userId,
        productId,
        rating,
        title,
        comment,
        images: images || [],
        isVerifiedPurchase: hasPurchased,
        status: ReviewStatus.PENDING,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    this.logger.log(
      `Review created: ${review.id} for product ${productId} by user ${userId} (rating: ${rating})`
    );

    // Update product rating asynchronously
    this.updateProductRating(productId).catch((error) => {
      this.logger.error(`Failed to update product rating: ${error.message}`);
    });

    // Update vendor rating asynchronously
    this.updateVendorRating(product.vendorId).catch((error) => {
      this.logger.error(`Failed to update vendor rating: ${error.message}`);
    });

    return review;
  }

  /**
   * Find all reviews with filtering and pagination
   */
  async findAll(query: QueryReviewsDto) {
    const {
      page = 1,
      limit = 10,
      productId,
      userId,
      vendorId,
      rating,
      status,
      isVerifiedPurchase,
      withImages,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.ReviewWhereInput = {};

    if (productId) {
      where.productId = productId;
    }

    if (userId) {
      where.userId = userId;
    }

    if (vendorId) {
      where.product = {
        vendorId,
      };
    }

    if (rating !== undefined) {
      where.rating = rating;
    }

    if (status !== undefined) {
      where.status = status;
    }

    if (isVerifiedPurchase !== undefined) {
      where.isVerifiedPurchase = isVerifiedPurchase;
    }

    if (withImages) {
      where.images = {
        isEmpty: false,
      };
    }

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              images: {
                where: { isPrimary: true },
                select: { url: true },
                take: 1,
              },
            },
          },
        },
      }),
      this.prisma.review.count({ where }),
    ]);

    // Format product image
    const formattedReviews = reviews.map((review) => ({
      ...review,
      product: {
        ...review.product,
        image: review.product.images[0]?.url || null,
        images: undefined,
      },
    }));

    return {
      data: formattedReviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Find review by ID
   */
  async findById(id: string): Promise<Review> {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            vendorId: true,
            images: {
              where: { isPrimary: true },
              select: { url: true },
              take: 1,
            },
          },
        },
      },
    });

    if (!review) {
      throw new NotFoundException(`Review with ID ${id} not found`);
    }

    return review;
  }

  /**
   * Find reviews for a product
   */
  async findByProduct(productId: string, query: QueryReviewsDto) {
    return this.findAll({ ...query, productId });
  }

  /**
   * Find reviews by a user
   */
  async findByUser(userId: string, query: QueryReviewsDto) {
    return this.findAll({ ...query, userId });
  }

  /**
   * Find reviews for a vendor's products
   */
  async findByVendor(vendorId: string, query: QueryReviewsDto) {
    return this.findAll({ ...query, vendorId });
  }

  /**
   * Update a review (by the review author)
   */
  async update(
    id: string,
    userId: string,
    updateReviewDto: UpdateReviewDto
  ): Promise<Review> {
    const review = await this.findById(id);

    if (review.userId !== userId) {
      throw new ForbiddenException('You can only update your own reviews');
    }

    if (review.status === ReviewStatus.REJECTED) {
      throw new BadRequestException('Cannot update a rejected review');
    }

    const updated = await this.prisma.review.update({
      where: { id },
      data: {
        ...updateReviewDto,
        status: ReviewStatus.PENDING, // Reset to pending after update
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    this.logger.log(`Review updated: ${id} by user ${userId}`);

    // Update ratings if rating changed
    if (updateReviewDto.rating !== undefined) {
      this.updateProductRating(review.productId).catch((error) => {
        this.logger.error(`Failed to update product rating: ${error.message}`);
      });

      const product = await this.prisma.product.findUnique({
        where: { id: review.productId },
        select: { vendorId: true },
      });

      if (product) {
        this.updateVendorRating(product.vendorId).catch((error) => {
          this.logger.error(`Failed to update vendor rating: ${error.message}`);
        });
      }
    }

    return updated;
  }

  /**
   * Delete a review (by the review author)
   */
  async delete(id: string, userId: string): Promise<void> {
    const review = await this.findById(id);

    if (review.userId !== userId) {
      throw new ForbiddenException('You can only delete your own reviews');
    }

    const productId = review.productId;
    const vendorId = (review.product as any).vendorId;

    await this.prisma.review.delete({
      where: { id },
    });

    this.logger.log(`Review deleted: ${id} by user ${userId}`);

    // Update ratings
    this.updateProductRating(productId).catch((error) => {
      this.logger.error(`Failed to update product rating: ${error.message}`);
    });

    this.updateVendorRating(vendorId).catch((error) => {
      this.logger.error(`Failed to update vendor rating: ${error.message}`);
    });
  }

  /**
   * Moderate a review (admin only)
   */
  async moderate(
    id: string,
    moderatorId: string,
    moderateReviewDto: ModerateReviewDto
  ): Promise<Review> {
    const { status, rejectionReason } = moderateReviewDto;

    if (status === ReviewStatus.REJECTED && !rejectionReason) {
      throw new BadRequestException('Rejection reason is required when rejecting a review');
    }

    const review = await this.findById(id);

    const updated = await this.prisma.review.update({
      where: { id },
      data: {
        status,
        moderatedBy: moderatorId,
        moderatedAt: new Date(),
        rejectionReason: status === ReviewStatus.REJECTED ? rejectionReason : null,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    this.logger.log(`Review moderated: ${id} to ${status} by moderator ${moderatorId}`);

    // Update ratings when status changes to APPROVED or REJECTED
    if (status === ReviewStatus.APPROVED || status === ReviewStatus.REJECTED) {
      this.updateProductRating(review.productId).catch((error) => {
        this.logger.error(`Failed to update product rating: ${error.message}`);
      });

      const vendorId = (review.product as any).vendorId;
      this.updateVendorRating(vendorId).catch((error) => {
        this.logger.error(`Failed to update vendor rating: ${error.message}`);
      });
    }

    return updated;
  }

  /**
   * Mark review as helpful
   */
  async markHelpful(id: string): Promise<Review> {
    const review = await this.prisma.review.update({
      where: { id },
      data: {
        helpfulCount: {
          increment: 1,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    this.logger.log(`Review marked helpful: ${id}`);
    return review;
  }

  /**
   * Get review statistics for a product
   */
  async getProductStats(productId: string): Promise<ReviewStatsDto> {
    const reviews = await this.prisma.review.findMany({
      where: {
        productId,
        status: ReviewStatus.APPROVED,
      },
      select: {
        rating: true,
        isVerifiedPurchase: true,
        images: true,
      },
    });

    if (reviews.length === 0) {
      return {
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        verifiedPurchases: 0,
        withImages: 0,
      };
    }

    const averageRating =
      reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;

    const ratingDistribution = reviews.reduce((dist, review) => {
      dist[review.rating] = (dist[review.rating] || 0) + 1;
      return dist;
    }, {} as Record<number, number>);

    // Ensure all ratings 1-5 exist in distribution
    for (let i = 1; i <= 5; i++) {
      if (!ratingDistribution[i]) {
        ratingDistribution[i] = 0;
      }
    }

    const verifiedPurchases = reviews.filter((r) => r.isVerifiedPurchase).length;
    const withImages = reviews.filter((r) => r.images && r.images.length > 0).length;

    return {
      averageRating: Math.round(averageRating * 10) / 10,
      totalReviews: reviews.length,
      ratingDistribution,
      verifiedPurchases,
      withImages,
    };
  }

  /**
   * Get review statistics for a vendor
   */
  async getVendorStats(vendorId: string): Promise<ReviewStatsDto> {
    const reviews = await this.prisma.review.findMany({
      where: {
        product: {
          vendorId,
        },
        status: ReviewStatus.APPROVED,
      },
      select: {
        rating: true,
        isVerifiedPurchase: true,
        images: true,
      },
    });

    if (reviews.length === 0) {
      return {
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        verifiedPurchases: 0,
        withImages: 0,
      };
    }

    const averageRating =
      reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;

    const ratingDistribution = reviews.reduce((dist, review) => {
      dist[review.rating] = (dist[review.rating] || 0) + 1;
      return dist;
    }, {} as Record<number, number>);

    // Ensure all ratings 1-5 exist in distribution
    for (let i = 1; i <= 5; i++) {
      if (!ratingDistribution[i]) {
        ratingDistribution[i] = 0;
      }
    }

    const verifiedPurchases = reviews.filter((r) => r.isVerifiedPurchase).length;
    const withImages = reviews.filter((r) => r.images && r.images.length > 0).length;

    return {
      averageRating: Math.round(averageRating * 10) / 10,
      totalReviews: reviews.length,
      ratingDistribution,
      verifiedPurchases,
      withImages,
    };
  }

  /**
   * Check if user has purchased a product
   */
  private async checkVerifiedPurchase(
    userId: string,
    productId: string
  ): Promise<boolean> {
    const order = await this.prisma.order.findFirst({
      where: {
        userId,
        status: {
          in: [OrderStatus.DELIVERED, OrderStatus.COMPLETED],
        },
        items: {
          some: {
            productId,
          },
        },
      },
    });

    return !!order;
  }

  /**
   * Update product average rating and review count
   */
  private async updateProductRating(productId: string): Promise<void> {
    const stats = await this.getProductStats(productId);

    await this.prisma.product.update({
      where: { id: productId },
      data: {
        rating: stats.averageRating,
        totalReviews: stats.totalReviews,
      },
    });

    this.logger.log(
      `Product rating updated: ${productId} - ${stats.averageRating} (${stats.totalReviews} reviews)`
    );
  }

  /**
   * Update vendor average rating and review count
   */
  private async updateVendorRating(vendorId: string): Promise<void> {
    const stats = await this.getVendorStats(vendorId);

    await this.prisma.vendor.update({
      where: { id: vendorId },
      data: {
        rating: stats.averageRating,
        totalReviews: stats.totalReviews,
      },
    });

    this.logger.log(
      `Vendor rating updated: ${vendorId} - ${stats.averageRating} (${stats.totalReviews} reviews)`
    );
  }

  /**
   * Get pending reviews count (for admin dashboard)
   */
  async getPendingCount(): Promise<number> {
    return this.prisma.review.count({
      where: {
        status: ReviewStatus.PENDING,
      },
    });
  }

  /**
   * Get flagged reviews (for admin moderation)
   */
  async getFlaggedReviews(query: QueryReviewsDto) {
    return this.findAll({ ...query, status: ReviewStatus.FLAGGED });
  }

  /**
   * Flag a review for moderation
   */
  async flag(id: string, userId: string): Promise<Review> {
    const review = await this.findById(id);

    if (review.status !== ReviewStatus.APPROVED) {
      throw new BadRequestException('Can only flag approved reviews');
    }

    const updated = await this.prisma.review.update({
      where: { id },
      data: {
        status: ReviewStatus.FLAGGED,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    this.logger.log(`Review flagged: ${id} by user ${userId}`);
    return updated;
  }
}
