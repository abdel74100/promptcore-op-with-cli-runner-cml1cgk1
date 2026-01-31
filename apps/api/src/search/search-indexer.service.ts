import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MeilisearchAdapter } from './adapters/meilisearch.adapter';
import { ProductStatus } from '@prisma/client';

@Injectable()
export class SearchIndexerService implements OnModuleInit {
  private readonly logger = new Logger(SearchIndexerService.name);
  private readonly indexName = 'products';

  constructor(
    private readonly prisma: PrismaService,
    private readonly meilisearch: MeilisearchAdapter,
  ) {}

  async onModuleInit() {
    await this.setupIndex();
  }

  /**
   * Setup Meilisearch index with configuration
   */
  async setupIndex() {
    try {
      await this.meilisearch.createIndex(this.indexName);
      
      // Configure searchable attributes
      await this.meilisearch.updateSearchableAttributes(this.indexName, [
        'name',
        'description',
        'shortDescription',
        'sku',
        'tags',
        'categoryName',
        'vendorBusinessName',
      ]);

      // Configure filterable attributes
      await this.meilisearch.updateFilterableAttributes(this.indexName, [
        'status',
        'categoryId',
        'vendorId',
        'price',
        'rating',
        'isFeatured',
        'isOnSale',
        'inStock',
        'tags',
      ]);

      // Configure sortable attributes
      await this.meilisearch.updateSortableAttributes(this.indexName, [
        'price',
        'rating',
        'salesCount',
        'viewCount',
        'createdAt',
        'updatedAt',
      ]);

      // Configure ranking rules
      await this.meilisearch.updateRankingRules(this.indexName, [
        'words',
        'typo',
        'proximity',
        'attribute',
        'sort',
        'exactness',
        'rating:desc',
        'salesCount:desc',
      ]);

      this.logger.log('Meilisearch index configured successfully');
    } catch (error) {
      this.logger.error('Failed to setup Meilisearch index', error.stack);
    }
  }

  /**
   * Index a single product
   */
  async indexProduct(productId: string) {
    try {
      const product = await this.prisma.product.findUnique({
        where: { id: productId, deletedAt: null },
        include: {
          vendor: {
            select: {
              id: true,
              businessName: true,
              displayName: true,
              slug: true,
              logo: true,
              rating: true,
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
            where: { isAvailable: true },
            select: {
              id: true,
              name: true,
              price: true,
              stock: true,
              attributes: true,
            },
          },
          images: {
            orderBy: { order: 'asc' },
            take: 1,
            select: {
              url: true,
              alt: true,
            },
          },
        },
      });

      if (!product) {
        this.logger.warn(`Product ${productId} not found for indexing`);
        return;
      }

      const searchDocument = this.transformProductToSearchDocument(product);
      await this.meilisearch.addDocuments(this.indexName, [searchDocument]);

      this.logger.log(`Product ${productId} indexed successfully`);
    } catch (error) {
      this.logger.error(`Failed to index product ${productId}`, error.stack);
      throw error;
    }
  }

  /**
   * Index multiple products
   */
  async indexProducts(productIds: string[]) {
    try {
      const products = await this.prisma.product.findMany({
        where: { id: { in: productIds }, deletedAt: null },
        include: {
          vendor: {
            select: {
              id: true,
              businessName: true,
              displayName: true,
              slug: true,
              logo: true,
              rating: true,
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
            where: { isAvailable: true },
            select: {
              id: true,
              name: true,
              price: true,
              stock: true,
              attributes: true,
            },
          },
          images: {
            orderBy: { order: 'asc' },
            take: 1,
            select: {
              url: true,
              alt: true,
            },
          },
        },
      });

      const searchDocuments = products.map((product) =>
        this.transformProductToSearchDocument(product),
      );

      await this.meilisearch.addDocuments(this.indexName, searchDocuments);

      this.logger.log(`${products.length} products indexed successfully`);
    } catch (error) {
      this.logger.error('Failed to index products', error.stack);
      throw error;
    }
  }

  /**
   * Remove product from index
   */
  async removeProduct(productId: string) {
    try {
      await this.meilisearch.deleteDocument(this.indexName, productId);
      this.logger.log(`Product ${productId} removed from index`);
    } catch (error) {
      this.logger.error(`Failed to remove product ${productId} from index`, error.stack);
      throw error;
    }
  }

  /**
   * Reindex all products
   */
  async reindexAll() {
    try {
      this.logger.log('Starting full reindex...');

      const batchSize = 100;
      let skip = 0;
      let totalIndexed = 0;

      while (true) {
        const products = await this.prisma.product.findMany({
          where: {
            deletedAt: null,
            status: { in: [ProductStatus.ACTIVE, ProductStatus.OUT_OF_STOCK] },
          },
          skip,
          take: batchSize,
          include: {
            vendor: {
              select: {
                id: true,
                businessName: true,
                displayName: true,
                slug: true,
                logo: true,
                rating: true,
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
              where: { isAvailable: true },
              select: {
                id: true,
                name: true,
                price: true,
                stock: true,
                attributes: true,
              },
            },
            images: {
              orderBy: { order: 'asc' },
              take: 1,
              select: {
                url: true,
                alt: true,
              },
            },
          },
        });

        if (products.length === 0) {
          break;
        }

        const searchDocuments = products.map((product) =>
          this.transformProductToSearchDocument(product),
        );

        await this.meilisearch.addDocuments(this.indexName, searchDocuments);

        totalIndexed += products.length;
        skip += batchSize;

        this.logger.log(`Indexed ${totalIndexed} products...`);
      }

      this.logger.log(`Full reindex completed. Total products indexed: ${totalIndexed}`);
    } catch (error) {
      this.logger.error('Failed to reindex all products', error.stack);
      throw error;
    }
  }

  /**
   * Clear all documents from index
   */
  async clearIndex() {
    try {
      await this.meilisearch.deleteAllDocuments(this.indexName);
      this.logger.log('Index cleared successfully');
    } catch (error) {
      this.logger.error('Failed to clear index', error.stack);
      throw error;
    }
  }

  /**
   * Transform product to search document
   */
  private transformProductToSearchDocument(product: any): any {
    const primaryImage = product.images?.[0];
    const hasVariants = product.variants && product.variants.length > 0;
    
    // Calculate total stock including variants
    const totalStock = hasVariants
      ? product.variants.reduce((sum: number, v: any) => sum + (v.stock || 0), 0)
      : product.stock;

    // Calculate price range from variants
    let minPrice = product.price;
    let maxPrice = product.price;
    
    if (hasVariants) {
      const prices = product.variants.map((v: any) => v.price);
      minPrice = Math.min(...prices);
      maxPrice = Math.max(...prices);
    }

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      shortDescription: product.shortDescription,
      sku: product.sku,
      price: product.price,
      minPrice,
      maxPrice,
      compareAtPrice: product.compareAtPrice,
      stock: totalStock,
      status: product.status,
      tags: product.tags || [],
      rating: product.rating || 0,
      reviewCount: product.reviewCount || 0,
      salesCount: product.salesCount || 0,
      viewCount: product.viewCount || 0,
      isFeatured: product.isFeatured || false,
      isOnSale: product.isOnSale || false,
      inStock: totalStock > 0,
      image: primaryImage?.url || null,
      imageAlt: primaryImage?.alt || product.name,
      categoryId: product.category?.id || null,
      categoryName: product.category?.name || null,
      categorySlug: product.category?.slug || null,
      vendorId: product.vendor.id,
      vendorBusinessName: product.vendor.businessName,
      vendorDisplayName: product.vendor.displayName,
      vendorSlug: product.vendor.slug,
      vendorLogo: product.vendor.logo,
      vendorRating: product.vendor.rating || 0,
      hasVariants,
      variantCount: product.variants?.length || 0,
      weight: product.weight,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    };
  }

  /**
   * Get index stats
   */
  async getIndexStats() {
    try {
      const stats = await this.meilisearch.getIndexStats(this.indexName);
      return stats;
    } catch (error) {
      this.logger.error('Failed to get index stats', error.stack);
      throw error;
    }
  }
}
