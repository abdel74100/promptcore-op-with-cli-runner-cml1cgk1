import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Product, ProductStatus } from '@prisma/client';

/**
 * SearchService handles product search functionality
 * Falls back to database search when Meilisearch is not available
 */
@Injectable()
export class SearchService implements OnModuleInit {
  private readonly logger = new Logger(SearchService.name);
  private useMeilisearch = false;
  private meilisearchClient: any = null;
  private productsIndex: any = null;

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.initializeMeilisearch();
  }

  /**
   * Initialize Meilisearch client or use fallback
   */
  private async initializeMeilisearch() {
    const meilisearchHost = process.env.MEILISEARCH_HOST;
    const meilisearchKey = process.env.MEILISEARCH_MASTER_KEY;

    if (!meilisearchHost) {
      this.logger.warn(
        '⚠️  Meilisearch not configured. Using database search fallback.',
      );
      this.logger.warn(
        '   Set MEILISEARCH_HOST and MEILISEARCH_MASTER_KEY environment variables to enable full-text search.',
      );
      return;
    }

    try {
      const { MeiliSearch } = await import('meilisearch');
      this.meilisearchClient = new MeiliSearch({
        host: meilisearchHost,
        apiKey: meilisearchKey,
      });

      // Test connection
      await this.meilisearchClient.health();

      // Get or create products index
      this.productsIndex = this.meilisearchClient.index('products');

      // Configure index settings
      await this.configureIndex();

      this.useMeilisearch = true;
      this.logger.log('✅ Meilisearch connected successfully');
    } catch (error) {
      this.logger.error(
        `Failed to connect to Meilisearch: ${error.message}. Falling back to database search.`,
      );
      this.useMeilisearch = false;
      this.meilisearchClient = null;
      this.productsIndex = null;
    }
  }

  /**
   * Configure Meilisearch index settings
   */
  private async configureIndex() {
    if (!this.productsIndex) return;

    try {
      await this.productsIndex.updateSettings({
        searchableAttributes: [
          'name',
          'description',
          'shortDescription',
          'sku',
          'tags',
          'categoryName',
          'vendorName',
        ],
        filterableAttributes: [
          'status',
          'categoryId',
          'vendorId',
          'price',
          'rating',
          'isFeatured',
          'isOnSale',
          'inStock',
          'tags',
        ],
        sortableAttributes: [
          'price',
          'rating',
          'salesCount',
          'viewCount',
          'createdAt',
          'updatedAt',
        ],
        rankingRules: [
          'words',
          'typo',
          'proximity',
          'attribute',
          'sort',
          'exactness',
          'rating:desc',
          'salesCount:desc',
        ],
        displayedAttributes: [
          'id',
          'name',
          'slug',
          'description',
          'shortDescription',
          'price',
          'compareAtPrice',
          'sku',
          'stock',
          'status',
          'images',
          'tags',
          'rating',
          'reviewCount',
          'isFeatured',
          'isOnSale',
          'vendorId',
          'vendorName',
          'categoryId',
          'categoryName',
          'createdAt',
        ],
      });

      this.logger.log('Meilisearch index configured successfully');
    } catch (error) {
      this.logger.error(`Failed to configure index: ${error.message}`);
    }
  }

  /**
   * Index a single product
   */
  async indexProduct(productId: string): Promise<void> {
    if (!this.useMeilisearch) {
      return;
    }

    try {
      const product = await this.prisma.product.findUnique({
        where: { id: productId, deletedAt: null },
        include: {
          vendor: {
            select: {
              id: true,
              businessName: true,
              displayName: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!product) {
        this.logger.warn(`Product ${productId} not found for indexing`);
        return;
      }

      const searchDocument = this.transformProductToSearchDocument(product);
      await this.productsIndex.addDocuments([searchDocument]);

      this.logger.debug(`Product ${productId} indexed successfully`);
    } catch (error) {
      this.logger.error(`Failed to index product ${productId}: ${error.message}`);
    }
  }

  /**
   * Index multiple products in bulk
   */
  async indexProducts(productIds: string[]): Promise<void> {
    if (!this.useMeilisearch) {
      return;
    }

    try {
      const products = await this.prisma.product.findMany({
        where: { id: { in: productIds }, deletedAt: null },
        include: {
          vendor: {
            select: {
              id: true,
              businessName: true,
              displayName: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      const searchDocuments = products.map((product) =>
        this.transformProductToSearchDocument(product),
      );

      await this.productsIndex.addDocuments(searchDocuments);

      this.logger.log(`Indexed ${products.length} products successfully`);
    } catch (error) {
      this.logger.error(`Failed to bulk index products: ${error.message}`);
    }
  }

  /**
   * Index all products (for initial setup or full reindex)
   */
  async indexAllProducts(): Promise<void> {
    if (!this.useMeilisearch) {
      this.logger.warn('Meilisearch not available, skipping full index');
      return;
    }

    try {
      this.logger.log('Starting full product reindex...');

      const batchSize = 100;
      let skip = 0;
      let totalIndexed = 0;

      while (true) {
        const products = await this.prisma.product.findMany({
          where: { deletedAt: null },
          include: {
            vendor: {
              select: {
                id: true,
                businessName: true,
                displayName: true,
              },
            },
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          skip,
          take: batchSize,
        });

        if (products.length === 0) {
          break;
        }

        const searchDocuments = products.map((product) =>
          this.transformProductToSearchDocument(product),
        );

        await this.productsIndex.addDocuments(searchDocuments);

        totalIndexed += products.length;
        skip += batchSize;

        this.logger.log(`Indexed ${totalIndexed} products...`);
      }

      this.logger.log(`✅ Full reindex complete. Total products indexed: ${totalIndexed}`);
    } catch (error) {
      this.logger.error(`Failed to index all products: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete product from index
   */
  async deleteProduct(productId: string): Promise<void> {
    if (!this.useMeilisearch) {
      return;
    }

    try {
      await this.productsIndex.deleteDocument(productId);
      this.logger.debug(`Product ${productId} removed from index`);
    } catch (error) {
      this.logger.error(`Failed to delete product ${productId} from index: ${error.message}`);
    }
  }

  /**
   * Search products with filters
   */
  async searchProducts(params: SearchProductsParams): Promise<SearchProductsResult> {
    const {
      query = '',
      page = 1,
      limit = 20,
      filters = {},
      sort = 'createdAt:desc',
    } = params;

    if (this.useMeilisearch) {
      return this.searchWithMeilisearch(query, page, limit, filters, sort);
    } else {
      return this.searchWithDatabase(query, page, limit, filters, sort);
    }
  }

  /**
   * Search using Meilisearch
   */
  private async searchWithMeilisearch(
    query: string,
    page: number,
    limit: number,
    filters: SearchFilters,
    sort: string,
  ): Promise<SearchProductsResult> {
    try {
      const offset = (page - 1) * limit;
      const filterArray = this.buildMeilisearchFilters(filters);

      const searchParams: any = {
        limit,
        offset,
        filter: filterArray.length > 0 ? filterArray : undefined,
      };

      if (sort) {
        searchParams.sort = [sort];
      }

      const results = await this.productsIndex.search(query, searchParams);

      return {
        data: results.hits,
        pagination: {
          page,
          limit,
          total: results.estimatedTotalHits,
          totalPages: Math.ceil(results.estimatedTotalHits / limit),
        },
        processingTimeMs: results.processingTimeMs,
        query: results.query,
      };
    } catch (error) {
      this.logger.error(`Meilisearch search failed: ${error.message}. Falling back to database.`);
      return this.searchWithDatabase(query, page, limit, filters, sort);
    }
  }

  /**
   * Search using database (fallback)
   */
  private async searchWithDatabase(
    query: string,
    page: number,
    limit: number,
    filters: SearchFilters,
    sort: string,
  ): Promise<SearchProductsResult> {
    const startTime = Date.now();
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
    };

    // Text search
    if (query) {
      where.OR = [
        { name: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { shortDescription: { contains: query, mode: 'insensitive' } },
        { sku: { contains: query, mode: 'insensitive' } },
        { tags: { has: query.toLowerCase() } },
      ];
    }

    // Apply filters
    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.categoryId) {
      where.categoryId = filters.categoryId;
    }

    if (filters.vendorId) {
      where.vendorId = filters.vendorId;
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.price = {};
      if (filters.minPrice !== undefined) {
        where.price.gte = filters.minPrice;
      }
      if (filters.maxPrice !== undefined) {
        where.price.lte = filters.maxPrice;
      }
    }

    if (filters.minRating !== undefined) {
      where.rating = { gte: filters.minRating };
    }

    if (filters.isFeatured !== undefined) {
      where.isFeatured = filters.isFeatured;
    }

    if (filters.isOnSale !== undefined) {
      where.isOnSale = filters.isOnSale;
    }

    if (filters.inStock !== undefined && filters.inStock) {
      where.stock = { gt: 0 };
      where.status = ProductStatus.ACTIVE;
    }

    if (filters.tags && filters.tags.length > 0) {
      where.tags = { hasSome: filters.tags };
    }

    // Parse sort
    const [sortField, sortOrder] = sort.split(':');
    const orderBy: any = {};
    orderBy[sortField] = sortOrder || 'desc';

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          vendor: {
            select: {
              id: true,
              businessName: true,
              displayName: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    const processingTimeMs = Date.now() - startTime;

    return {
      data: products.map((product) => this.transformProductToSearchDocument(product)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      processingTimeMs,
      query,
    };
  }

  /**
   * Get search suggestions/autocomplete
   */
  async getSuggestions(query: string, limit: number = 10): Promise<string[]> {
    if (!query || query.length < 2) {
      return [];
    }

    if (this.useMeilisearch) {
      try {
        const results = await this.productsIndex.search(query, {
          limit,
          attributesToRetrieve: ['name'],
        });
        return results.hits.map((hit: any) => hit.name);
      } catch (error) {
        this.logger.error(`Failed to get suggestions: ${error.message}`);
      }
    }

    // Fallback to database
    const products = await this.prisma.product.findMany({
      where: {
        deletedAt: null,
        status: ProductStatus.ACTIVE,
        name: { contains: query, mode: 'insensitive' },
      },
      select: { name: true },
      take: limit,
      orderBy: { salesCount: 'desc' },
    });

    return products.map((p) => p.name);
  }

  /**
   * Get facets/aggregations for filters
   */
  async getFacets(query: string = ''): Promise<SearchFacets> {
    const where: any = {
      deletedAt: null,
      status: ProductStatus.ACTIVE,
    };

    if (query) {
      where.OR = [
        { name: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { tags: { has: query.toLowerCase() } },
      ];
    }

    const [categories, vendors, priceStats, tags] = await Promise.all([
      // Category facets
      this.prisma.product.groupBy({
        by: ['categoryId'],
        where,
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 20,
      }),
      // Vendor facets
      this.prisma.product.groupBy({
        by: ['vendorId'],
        where,
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 20,
      }),
      // Price range
      this.prisma.product.aggregate({
        where,
        _min: { price: true },
        _max: { price: true },
        _avg: { price: true },
      }),
      // Popular tags
      this.prisma.product.findMany({
        where,
        select: { tags: true },
        take: 1000,
      }),
    ]);

    // Aggregate tags
    const tagCounts: Record<string, number> = {};
    tags.forEach((product) => {
      product.tags.forEach((tag) => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });

    const sortedTags = Object.entries(tagCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 20)
      .map(([tag, count]) => ({ value: tag, count }));

    // Get category and vendor names
    const categoryIds = categories.map((c) => c.categoryId).filter(Boolean) as string[];
    const vendorIds = vendors.map((v) => v.vendorId);

    const [categoryDetails, vendorDetails] = await Promise.all([
      this.prisma.productCategory.findMany({
        where: { id: { in: categoryIds } },
        select: { id: true, name: true },
      }),
      this.prisma.vendor.findMany({
        where: { id: { in: vendorIds } },
        select: { id: true, businessName: true, displayName: true },
      }),
    ]);

    const categoryMap = new Map(categoryDetails.map((c) => [c.id, c.name]));
    const vendorMap = new Map(
      vendorDetails.map((v) => [v.id, v.displayName || v.businessName]),
    );

    return {
      categories: categories.map((c) => ({
        id: c.categoryId,
        name: categoryMap.get(c.categoryId!) || 'Unknown',
        count: c._count.id,
      })),
      vendors: vendors.map((v) => ({
        id: v.vendorId,
        name: vendorMap.get(v.vendorId) || 'Unknown',
        count: v._count.id,
      })),
      priceRange: {
        min: priceStats._min.price || 0,
        max: priceStats._max.price || 0,
        avg: priceStats._avg.price || 0,
      },
      tags: sortedTags,
    };
  }

  /**
   * Transform product to search document
   */
  private transformProductToSearchDocument(product: any): any {
    const images = Array.isArray(product.images) ? product.images : [];
    const primaryImage = images[0] || null;

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      shortDescription: product.shortDescription,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      sku: product.sku,
      stock: product.stock,
      status: product.status,
      images: images,
      primaryImage,
      tags: product.tags || [],
      rating: product.rating,
      reviewCount: product.reviewCount,
      salesCount: product.salesCount,
      viewCount: product.viewCount,
      isFeatured: product.isFeatured,
      isOnSale: product.isOnSale,
      inStock: product.stock > 0,
      vendorId: product.vendorId,
      vendorName: product.vendor?.displayName || product.vendor?.businessName || '',
      categoryId: product.categoryId,
      categoryName: product.category?.name || '',
      createdAt: product.createdAt?.getTime ? product.createdAt.getTime() : product.createdAt,
      updatedAt: product.updatedAt?.getTime ? product.updatedAt.getTime() : product.updatedAt,
    };
  }

  /**
   * Build Meilisearch filter array
   */
  private buildMeilisearchFilters(filters: SearchFilters): string[] {
    const filterArray: string[] = [];

    if (filters.status) {
      filterArray.push(`status = "${filters.status}"`);
    }

    if (filters.categoryId) {
      filterArray.push(`categoryId = "${filters.categoryId}"`);
    }

    if (filters.vendorId) {
      filterArray.push(`vendorId = "${filters.vendorId}"`);
    }

    if (filters.minPrice !== undefined) {
      filterArray.push(`price >= ${filters.minPrice}`);
    }

    if (filters.maxPrice !== undefined) {
      filterArray.push(`price <= ${filters.maxPrice}`);
    }

    if (filters.minRating !== undefined) {
      filterArray.push(`rating >= ${filters.minRating}`);
    }

    if (filters.isFeatured !== undefined) {
      filterArray.push(`isFeatured = ${filters.isFeatured}`);
    }

    if (filters.isOnSale !== undefined) {
      filterArray.push(`isOnSale = ${filters.isOnSale}`);
    }

    if (filters.inStock !== undefined && filters.inStock) {
      filterArray.push(`inStock = true`);
    }

    if (filters.tags && filters.tags.length > 0) {
      const tagFilters = filters.tags.map((tag) => `tags = "${tag}"`).join(' OR ');
      filterArray.push(`(${tagFilters})`);
    }

    return filterArray;
  }

  /**
   * Clear all products from index
   */
  async clearIndex(): Promise<void> {
    if (!this.useMeilisearch) {
      this.logger.warn('Meilisearch not available');
      return;
    }

    try {
      await this.productsIndex.deleteAllDocuments();
      this.logger.log('Search index cleared successfully');
    } catch (error) {
      this.logger.error(`Failed to clear index: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get index stats
   */
  async getIndexStats(): Promise<any> {
    if (!this.useMeilisearch) {
      const count = await this.prisma.product.count({ where: { deletedAt: null } });
      return {
        useMeilisearch: false,
        totalProducts: count,
        message: 'Using database search fallback',
      };
    }

    try {
      const stats = await this.productsIndex.getStats();
      return {
        useMeilisearch: true,
        ...stats,
      };
    } catch (error) {
      this.logger.error(`Failed to get index stats: ${error.message}`);
      throw error;
    }
  }
}

// Types
export interface SearchProductsParams {
  query?: string;
  page?: number;
  limit?: number;
  filters?: SearchFilters;
  sort?: string;
}

export interface SearchFilters {
  status?: ProductStatus;
  categoryId?: string;
  vendorId?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  isFeatured?: boolean;
  isOnSale?: boolean;
  inStock?: boolean;
  tags?: string[];
}

export interface SearchProductsResult {
  data: any[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  processingTimeMs: number;
  query: string;
}

export interface SearchFacets {
  categories: Array<{ id: string | null; name: string; count: number }>;
  vendors: Array<{ id: string; name: string; count: number }>;
  priceRange: {
    min: number;
    max: number;
    avg: number;
  };
  tags: Array<{ value: string; count: number }>;
}
