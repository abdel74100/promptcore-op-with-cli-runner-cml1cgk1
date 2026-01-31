import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Product, ProductStatus, Prisma, UserRole } from '@prisma/client';
import {
  CreateProductDto,
  UpdateProductDto,
  QueryProductsDto,
  BulkUpdateStatusDto,
  UpdateVariantDto,
} from './dto';

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new product with variants (vendor only)
   */
  async create(vendorId: string, createProductDto: CreateProductDto) {
    const { variants, images, tags, dimensions, metadata, ...productData } = createProductDto;

    // Verify category exists
    const category = await this.prisma.category.findUnique({
      where: { id: createProductDto.categoryId },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${createProductDto.categoryId} not found`);
    }

    // Generate unique slug from name
    const baseSlug = this.generateSlug(createProductDto.name);
    const slug = await this.ensureUniqueSlug(baseSlug);

    // Calculate price range from variants
    const prices = variants.map(v => v.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);

    // Calculate average cost
    const avgCost = variants.reduce((sum, v) => sum + v.costPerItem, 0) / variants.length;

    // Create product with variants
    const product = await this.prisma.product.create({
      data: {
        vendorId,
        categoryId: createProductDto.categoryId,
        name: createProductDto.name,
        slug,
        description: createProductDto.description,
        shortDescription: createProductDto.description.substring(0, 200),
        price: minPrice,
        compareAtPrice: maxPrice > minPrice ? maxPrice : null,
        costPerItem: avgCost,
        stock: totalStock,
        sku: variants[0].sku.split('-')[0], // Base SKU from first variant
        status: createProductDto.status || ProductStatus.DRAFT,
        weight: createProductDto.weight,
        length: dimensions?.length,
        width: dimensions?.width,
        height: dimensions?.height,
        tags: tags || [],
        metaTitle: createProductDto.seoTitle,
        metaDescription: createProductDto.seoDescription,
        metaKeywords: createProductDto.seoKeywords || [],
        metadata: metadata || Prisma.JsonNull,
        variants: {
          create: variants.map((variant, index) => ({
            name: variant.name,
            sku: variant.sku,
            price: variant.price,
            compareAtPrice: variant.compareAtPrice,
            costPerItem: variant.costPerItem,
            stock: variant.stock,
            lowStockThreshold: variant.lowStockThreshold || 5,
            barcode: variant.barcode,
            image: variant.image,
            attributes: variant.attributes || Prisma.JsonNull,
            isAvailable: variant.isAvailable ?? true,
            order: index,
          })),
        },
        images: images ? {
          create: images.map((url, index) => ({
            url,
            alt: `${createProductDto.name} - Image ${index + 1}`,
            isPrimary: index === 0,
            order: index,
          })),
        } : undefined,
      },
      include: {
        vendor: {
          select: {
            id: true,
            businessName: true,
            slug: true,
            logo: true,
            rating: true,
            totalReviews: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        variants: {
          orderBy: { order: 'asc' },
        },
        images: {
          orderBy: { order: 'asc' },
        },
      },
    });

    this.logger.log(`Product created: ${product.name} (${product.id}) by vendor ${vendorId}`);
    return product;
  }

  /**
   * Find all products with pagination and filtering
   */
  async findAll(query: QueryProductsDto) {
    const {
      page = 1,
      limit = 10,
      search,
      status,
      categoryId,
      vendorId,
      minPrice,
      maxPrice,
      minRating,
      isFeatured,
      isNewArrival,
      onSale,
      inStock,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      includeVariants = false,
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { tags: { has: search.toLowerCase() } },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (vendorId) {
      where.vendorId = vendorId;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) {
        where.price.gte = minPrice;
      }
      if (maxPrice !== undefined) {
        where.price.lte = maxPrice;
      }
    }

    if (minRating !== undefined) {
      where.rating = { gte: minRating };
    }

    if (isFeatured !== undefined) {
      where.isFeatured = isFeatured;
    }

    if (onSale !== undefined && onSale) {
      where.compareAtPrice = { not: null };
    }

    if (inStock !== undefined && inStock) {
      where.stock = { gt: 0 };
      where.status = ProductStatus.ACTIVE;
    }

    if (isNewArrival !== undefined && isNewArrival) {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      where.createdAt = { gte: thirtyDaysAgo };
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          vendor: {
            select: {
              id: true,
              businessName: true,
              slug: true,
              logo: true,
              rating: true,
              totalReviews: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          images: {
            orderBy: { order: 'asc' },
            take: 5,
          },
          variants: includeVariants ? {
            orderBy: { order: 'asc' },
            where: { isAvailable: true },
          } : false,
          _count: {
            select: {
              reviews: true,
              variants: true,
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Find all products for a specific vendor
   */
  async findByVendor(vendorId: string, query: QueryProductsDto) {
    return this.findAll({ ...query, vendorId });
  }

  /**
   * Find product by ID with full details
   */
  async findById(id: string, includeVariants = true) {
    const product = await this.prisma.product.findUnique({
      where: { id, deletedAt: null },
      include: {
        vendor: {
          select: {
            id: true,
            businessName: true,
            slug: true,
            logo: true,
            rating: true,
            totalReviews: true,
            status: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            parent: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        variants: includeVariants ? {
          orderBy: { order: 'asc' },
        } : false,
        images: {
          orderBy: { order: 'asc' },
        },
        _count: {
          select: {
            reviews: true,
            variants: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    // Increment view count asynchronously
    this.incrementViewCount(id).catch(err => 
      this.logger.error(`Failed to increment view count for product ${id}:`, err)
    );

    return product;
  }

  /**
   * Find product by slug (public view)
   */
  async findBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug, deletedAt: null },
      include: {
        vendor: {
          select: {
            id: true,
            businessName: true,
            slug: true,
            logo: true,
            rating: true,
            totalReviews: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            parent: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        variants: {
          where: { isAvailable: true },
          orderBy: { order: 'asc' },
        },
        images: {
          orderBy: { order: 'asc' },
        },
        reviews: {
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
        },
        _count: {
          select: {
            reviews: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with slug "${slug}" not found`);
    }

    // Increment view count asynchronously
    this.incrementViewCount(product.id).catch(err => 
      this.logger.error(`Failed to increment view count for product ${product.id}:`, err)
    );

    return product;
  }

  /**
   * Update product (vendor can only update their own products)
   */
  async update(
    id: string,
    vendorId: string,
    updateProductDto: UpdateProductDto,
    userRole: UserRole,
  ) {
    const product = await this.prisma.product.findUnique({
      where: { id, deletedAt: null },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    // Check ownership (vendors can only update their own products)
    if (userRole === UserRole.VENDOR && product.vendorId !== vendorId) {
      throw new ForbiddenException('You do not have permission to update this product');
    }

    const { tags, metadata, dimensions, ...updateData } = updateProductDto;

    // Handle slug update if name changed
    let slug = product.slug;
    if (updateProductDto.name && updateProductDto.name !== product.name) {
      const baseSlug = this.generateSlug(updateProductDto.name);
      slug = await this.ensureUniqueSlug(baseSlug, id);
    }

    const updatedProduct = await this.prisma.product.update({
      where: { id },
      data: {
        ...updateData,
        slug,
        tags: tags !== undefined ? tags : undefined,
        metadata: metadata !== undefined ? metadata : undefined,
        length: dimensions?.length,
        width: dimensions?.width,
        height: dimensions?.height,
      },
      include: {
        vendor: {
          select: {
            id: true,
            businessName: true,
            slug: true,
            logo: true,
            rating: true,
            totalReviews: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        variants: {
          orderBy: { order: 'asc' },
        },
        images: {
          orderBy: { order: 'asc' },
        },
      },
    });

    this.logger.log(`Product updated: ${updatedProduct.name} (${id})`);
    return updatedProduct;
  }

  /**
   * Update product status
   */
  async updateStatus(
    id: string,
    vendorId: string,
    status: ProductStatus,
    userRole: UserRole,
  ) {
    const product = await this.prisma.product.findUnique({
      where: { id, deletedAt: null },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    // Check ownership
    if (userRole === UserRole.VENDOR && product.vendorId !== vendorId) {
      throw new ForbiddenException('You do not have permission to update this product');
    }

    const updatedProduct = await this.prisma.product.update({
      where: { id },
      data: { status },
      include: {
        vendor: {
          select: {
            id: true,
            businessName: true,
            slug: true,
          },
        },
      },
    });

    this.logger.log(`Product status updated: ${id} to ${status}`);
    return updatedProduct;
  }

  /**
   * Bulk update product status
   */
  async bulkUpdateStatus(
    vendorId: string,
    bulkUpdateDto: BulkUpdateStatusDto,
    userRole: UserRole,
  ) {
    const { productIds, status } = bulkUpdateDto;

    // Verify all products exist and belong to vendor (if vendor role)
    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
        deletedAt: null,
        ...(userRole === UserRole.VENDOR ? { vendorId } : {}),
      },
      select: { id: true },
    });

    if (products.length !== productIds.length) {
      throw new BadRequestException('Some products not found or do not belong to this vendor');
    }

    const result = await this.prisma.product.updateMany({
      where: {
        id: { in: productIds },
        deletedAt: null,
      },
      data: { status },
    });

    this.logger.log(`Bulk status update: ${result.count} products updated to ${status}`);
    return { updated: result.count, status };
  }

  /**
   * Delete product (soft delete)
   */
  async remove(id: string, vendorId: string, userRole: UserRole) {
    const product = await this.prisma.product.findUnique({
      where: { id, deletedAt: null },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    // Check ownership
    if (userRole === UserRole.VENDOR && product.vendorId !== vendorId) {
      throw new ForbiddenException('You do not have permission to delete this product');
    }

    // Soft delete
    await this.prisma.product.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: ProductStatus.ARCHIVED,
      },
    });

    this.logger.log(`Product deleted: ${product.name} (${id})`);
    return { message: 'Product deleted successfully' };
  }

  /**
   * Update variant
   */
  async updateVariant(
    productId: string,
    variantId: string,
    vendorId: string,
    updateVariantDto: UpdateVariantDto,
    userRole: UserRole,
  ) {
    // Verify product exists and belongs to vendor
    const product = await this.prisma.product.findUnique({
      where: { id: productId, deletedAt: null },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${productId} not found`);
    }

    if (userRole === UserRole.VENDOR && product.vendorId !== vendorId) {
      throw new ForbiddenException('You do not have permission to update this product');
    }

    // Verify variant belongs to product
    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId, productId },
    });

    if (!variant) {
      throw new NotFoundException(`Variant with ID ${variantId} not found`);
    }

    // Check SKU uniqueness if updating
    if (updateVariantDto.sku && updateVariantDto.sku !== variant.sku) {
      const existingSku = await this.prisma.productVariant.findFirst({
        where: {
          sku: updateVariantDto.sku,
          id: { not: variantId },
        },
      });

      if (existingSku) {
        throw new ConflictException(`Variant with SKU "${updateVariantDto.sku}" already exists`);
      }
    }

    const updatedVariant = await this.prisma.productVariant.update({
      where: { id: variantId },
      data: {
        ...updateVariantDto,
        attributes: updateVariantDto.attributes !== undefined 
          ? updateVariantDto.attributes 
          : undefined,
      },
    });

    // Recalculate product stock if variant stock changed
    if (updateVariantDto.stock !== undefined) {
      await this.recalculateProductStock(productId);
    }

    this.logger.log(`Variant updated: ${variantId} for product ${productId}`);
    return updatedVariant;
  }

  /**
   * Delete variant
   */
  async removeVariant(
    productId: string,
    variantId: string,
    vendorId: string,
    userRole: UserRole,
  ) {
    // Verify product exists and belongs to vendor
    const product = await this.prisma.product.findUnique({
      where: { id: productId, deletedAt: null },
      include: {
        variants: true,
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${productId} not found`);
    }

    if (userRole === UserRole.VENDOR && product.vendorId !== vendorId) {
      throw new ForbiddenException('You do not have permission to update this product');
    }

    // Ensure product has more than one variant
    if (product.variants.length <= 1) {
      throw new BadRequestException('Cannot delete the last variant of a product');
    }

    // Verify variant belongs to product
    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId, productId },
    });

    if (!variant) {
      throw new NotFoundException(`Variant with ID ${variantId} not found`);
    }

    await this.prisma.productVariant.delete({
      where: { id: variantId },
    });

    // Recalculate product stock
    await this.recalculateProductStock(productId);

    this.logger.log(`Variant deleted: ${variantId} from product ${productId}`);
    return { message: 'Variant deleted successfully' };
  }

  /**
   * Get product analytics (for vendor dashboard)
   */
  async getProductAnalytics(vendorId: string) {
    const [
      totalProducts,
      activeProducts,
      draftProducts,
      outOfStock,
      lowStock,
      totalViews,
      totalSales,
    ] = await Promise.all([
      this.prisma.product.count({
        where: { vendorId, deletedAt: null },
      }),
      this.prisma.product.count({
        where: { vendorId, status: ProductStatus.ACTIVE, deletedAt: null },
      }),
      this.prisma.product.count({
        where: { vendorId, status: ProductStatus.DRAFT, deletedAt: null },
      }),
      this.prisma.product.count({
        where: { vendorId, status: ProductStatus.OUT_OF_STOCK, deletedAt: null },
      }),
      this.prisma.product.count({
        where: {
          vendorId,
          stock: { lte: 10 },
          status: ProductStatus.ACTIVE,
          deletedAt: null,
        },
      }),
      this.prisma.product.aggregate({
        where: { vendorId, deletedAt: null },
        _sum: { viewCount: true },
      }),
      this.prisma.product.aggregate({
        where: { vendorId, deletedAt: null },
        _sum: { totalSales: true },
      }),
    ]);

    return {
      totalProducts,
      activeProducts,
      draftProducts,
      outOfStock,
      lowStock,
      totalViews: totalViews._sum.viewCount || 0,
      totalSales: totalSales._sum.totalSales || 0,
    };
  }

  /**
   * Get top selling products
   */
  async getTopSelling(vendorId: string, limit = 10) {
    return this.prisma.product.findMany({
      where: { vendorId, deletedAt: null },
      take: limit,
      orderBy: { totalSales: 'desc' },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        images: {
          where: { isPrimary: true },
          take: 1,
        },
      },
    });
  }

  /**
   * Generate URL-friendly slug from name
   */
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove accents
      .replace(/[^a-z0-9]+/g, '-') // Replace non-alphanumeric with hyphens
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
  }

  /**
   * Ensure slug is unique by appending number if needed
   */
  private async ensureUniqueSlug(baseSlug: string, excludeId?: string): Promise<string> {
    let slug = baseSlug;
    let counter = 1;

    while (true) {
      const existing = await this.prisma.product.findUnique({
        where: { slug },
        select: { id: true },
      });

      if (!existing || existing.id === excludeId) {
        return slug;
      }

      slug = `${baseSlug}-${counter}`;
      counter++;
    }
  }

  /**
   * Increment view count
   */
  private async incrementViewCount(productId: string): Promise<void> {
    await this.prisma.product.update({
      where: { id: productId },
      data: { viewCount: { increment: 1 } },
    });
  }

  /**
   * Recalculate product stock from variants
   */
  private async recalculateProductStock(productId: string): Promise<void> {
    const variants = await this.prisma.productVariant.findMany({
      where: { productId, isAvailable: true },
      select: { stock: true, price: true },
    });

    const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
    const prices = variants.map(v => v.price);
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;

    const status = totalStock === 0 ? ProductStatus.OUT_OF_STOCK : undefined;

    await this.prisma.product.update({
      where: { id: productId },
      data: {
        stock: totalStock,
        price: minPrice,
        ...(status && { status }),
      },
    });
  }
}
