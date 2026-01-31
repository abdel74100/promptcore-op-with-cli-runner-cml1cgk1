import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { MeiliSearch, Index, SearchParams } from 'meilisearch';
import { Product } from '@prisma/client';
import {
  SearchableProduct,
  SearchResult,
  SearchFilters,
  FacetDistribution,
} from '../interfaces/search-result.interface';

/**
 * Meilisearch Adapter
 * Provides integration with Meilisearch for fast full-text search
 * Falls back to PostgreSQL-based search if Meilisearch is unavailable
 */
@Injectable()
export class MeilisearchAdapter implements OnModuleInit {
  private readonly logger = new Logger(MeilisearchAdapter.name);
  private client: MeiliSearch | null = null;
  private productIndex: Index | null = null;
  private isAvailable = false;
  private readonly indexName = 'products';

  constructor() {
    this.initializeClient();
  }

  async onModuleInit() {
    if (this.isAvailable) {
      await this.setupIndex();
    }
  }

  /**
   * Initialize Meilisearch client
   */
  private initializeClient() {
    const host = process.env.MEILISEARCH_HOST || 'http://localhost:7700';
    const apiKey = process.env.MEILISEARCH_API_KEY || '';

    try {
      this.client = new MeiliSearch({
        host,
        apiKey,
      });
      this.isAvailable = true;
      this.logger.log(`Meilisearch client initialized: ${host}`);
    } catch (error) {
      this.logger.warn('Meilisearch client initialization failed, using fallback mode');
      this.isAvailable = false;
    }
  }

  /**
   * Setup product index with configuration
   */
  private async setupIndex() {
    if (!this.client) return;

    try {
      this.productIndex = this.client.index(this.indexName);

      // Configure searchable attributes
      await this.productIndex.updateSearchableAttributes([
        'name',
        'description',
        'shortDescription',
        'sku',
        'tags',
        'vendorBusinessName',
        'categoryName',
      ]);

      // Configure filterable attributes
      await this.productIndex.updateFilterableAttributes([
        'status',
        'vendorId',
        'categoryId',
        'price',
        'rating',
        'stock',
        'isFeatured',
        'isOnSale',
        'tags',
        'createdAt',
      ]);

      // Configure sortable attributes
      await this.productIndex.updateSortableAttributes([
        'price',
        'rating',
        'createdAt',
        'salesCount',
        'viewCount',
        'name',
      ]);

      // Configure ranking rules
      await this.productIndex.updateRankingRules([
        'words',
        'typo',
        'proximity',
        'attribute',
        'sort',
        'exactness',
        'rating:desc',
        'salesCount:desc',
      ]);

      // Configure faceting
      await this.productIndex.updateFaceting({
        maxValuesPerFacet: 100,
      });

      // Configure pagination
      await this.productIndex.updatePagination({
        maxTotalHits: 10000,
      });

      this.logger.log('Meilisearch product index configured successfully');
    } catch (error) {
      this.logger.error('Failed to setup Meilisearch index:', error);
      this.isAvailable = false;
    }
  }

  /**
   * Check if Meilisearch is available
   */
  isHealthy(): boolean {
    return this.isAvailable && this.client !== null;
  }

  /**
   * Get health status
   */
  async getHealth(): Promise<{ available: boolean; host?: string }> {
    if (!this.isAvailable || !this.client) {
      return { available: false };
    }

    try {
      const health = await this.client.health();
      return {
        available: health.status === 'available',
        host: process.env.MEILISEARCH_HOST,
      };
    } catch (error) {
      this.logger.error('Health check failed:', error);
      return { available: false };
    }
  }

  /**
   * Index a single product
   */
  async indexProduct(product: SearchableProduct): Promise<void> {
    if (!this.isAvailable || !this.productIndex) {
      this.logger.warn('Meilisearch not available, skipping product indexing');
      return;
    }

    try {
      await this.productIndex.addDocuments([product], { primaryKey: 'id' });
      this.logger.debug(`Product indexed: ${product.id}`);
    } catch (error) {
      this.logger.error(`Failed to index product ${product.id}:`, error);
      throw error;
    }
  }

  /**
   * Index multiple products in bulk
   */
  async indexProducts(products: SearchableProduct[]): Promise<void> {
    if (!this.isAvailable || !this.productIndex) {
      this.logger.warn('Meilisearch not available, skipping bulk indexing');
      return;
    }

    if (products.length === 0) {
      return;
    }

    try {
      const task = await this.productIndex.addDocuments(products, { primaryKey: 'id' });
      this.logger.log(`Bulk indexing ${products.length} products, task ID: ${task.taskUid}`);
    } catch (error) {
      this.logger.error('Failed to bulk index products:', error);
      throw error;
    }
  }

  /**
   * Update a product in the index
   */
  async updateProduct(product: SearchableProduct): Promise<void> {
    if (!this.isAvailable || !this.productIndex) {
      this.logger.warn('Meilisearch not available, skipping product update');
      return;
    }

    try {
      await this.productIndex.updateDocuments([product], { primaryKey: 'id' });
      this.logger.debug(`Product updated: ${product.id}`);
    } catch (error) {
      this.logger.error(`Failed to update product ${product.id}:`, error);
      throw error;
    }
  }

  /**
   * Delete a product from the index
   */
  async deleteProduct(productId: string): Promise<void> {
    if (!this.isAvailable || !this.productIndex) {
      this.logger.warn('Meilisearch not available, skipping product deletion');
      return;
    }

    try {
      await this.productIndex.deleteDocument(productId);
      this.logger.debug(`Product deleted: ${productId}`);
    } catch (error) {
      this.logger.error(`Failed to delete product ${productId}:`, error);
      throw error;
    }
  }

  /**
   * Delete multiple products from the index
   */
  async deleteProducts(productIds: string[]): Promise<void> {
    if (!this.isAvailable || !this.productIndex) {
      this.logger.warn('Meilisearch not available, skipping bulk deletion');
      return;
    }

    if (productIds.length === 0) {
      return;
    }

    try {
      await this.productIndex.deleteDocuments(productIds);
      this.logger.log(`Deleted ${productIds.length} products from index`);
    } catch (error) {
      this.logger.error('Failed to bulk delete products:', error);
      throw error;
    }
  }

  /**
   * Clear all products from the index
   */
  async clearIndex(): Promise<void> {
    if (!this.isAvailable || !this.productIndex) {
      this.logger.warn('Meilisearch not available, skipping index clear');
      return;
    }

    try {
      await this.productIndex.deleteAllDocuments();
      this.logger.log('Product index cleared');
    } catch (error) {
      this.logger.error('Failed to clear index:', error);
      throw error;
    }
  }

  /**
   * Search products
   */
  async search(
    query: string,
    filters: SearchFilters,
    page: number = 1,
    limit: number = 20,
  ): Promise<SearchResult<SearchableProduct>> {
    if (!this.isAvailable || !this.productIndex) {
      throw new Error('Meilisearch not available');
    }

    const offset = (page - 1) * limit;

    // Build filter string
    const filterStrings: string[] = [];

    if (filters.status) {
      filterStrings.push(`status = "${filters.status}"`);
    }

    if (filters.vendorId) {
      filterStrings.push(`vendorId = "${filters.vendorId}"`);
    }

    if (filters.categoryId) {
      filterStrings.push(`categoryId = "${filters.categoryId}"`);
    }

    if (filters.minPrice !== undefined && filters.maxPrice !== undefined) {
      filterStrings.push(`price ${filters.minPrice} TO ${filters.maxPrice}`);
    } else if (filters.minPrice !== undefined) {
      filterStrings.push(`price >= ${filters.minPrice}`);
    } else if (filters.maxPrice !== undefined) {
      filterStrings.push(`price <= ${filters.maxPrice}`);
    }

    if (filters.minRating !== undefined) {
      filterStrings.push(`rating >= ${filters.minRating}`);
    }

    if (filters.isFeatured !== undefined) {
      filterStrings.push(`isFeatured = ${filters.isFeatured}`);
    }

    if (filters.isOnSale !== undefined) {
      filterStrings.push(`isOnSale = ${filters.isOnSale}`);
    }

    if (filters.inStock !== undefined && filters.inStock) {
      filterStrings.push(`stock > 0`);
    }

    if (filters.tags && filters.tags.length > 0) {
      const tagFilters = filters.tags.map(tag => `tags = "${tag}"`).join(' OR ');
      filterStrings.push(`(${tagFilters})`);
    }

    // Build sort parameter
    const sortBy: string[] = [];
    if (filters.sortBy) {
      const direction = filters.sortOrder === 'asc' ? 'asc' : 'desc';
      sortBy.push(`${filters.sortBy}:${direction}`);
    }

    const searchParams: SearchParams = {
      q: query,
      offset,
      limit,
      filter: filterStrings.length > 0 ? filterStrings : undefined,
      sort: sortBy.length > 0 ? sortBy : undefined,
      facets: [
        'status',
        'categoryId',
        'vendorId',
        'tags',
        'isFeatured',
        'isOnSale',
      ],
      attributesToHighlight: ['name', 'description'],
      highlightPreTag: '<mark>',
      highlightPostTag: '</mark>',
    };

    try {
      const results = await this.productIndex.search<SearchableProduct>(
        query,
        searchParams,
      );

      const facets = this.processFacets(results.facetDistribution || {});

      return {
        hits: results.hits,
        query,
        page,
        limit,
        total: results.estimatedTotalHits || 0,
        totalPages: Math.ceil((results.estimatedTotalHits || 0) / limit),
        processingTimeMs: results.processingTimeMs,
        facets,
      };
    } catch (error) {
      this.logger.error('Search failed:', error);
      throw error;
    }
  }

  /**
   * Get suggestions/autocomplete
   */
  async getSuggestions(query: string, limit: number = 5): Promise<string[]> {
    if (!this.isAvailable || !this.productIndex) {
      return [];
    }

    try {
      const results = await this.productIndex.search<SearchableProduct>(query, {
        limit,
        attributesToRetrieve: ['name'],
        filter: ['status = "ACTIVE"'],
      });

      return results.hits.map(hit => hit.name);
    } catch (error) {
      this.logger.error('Failed to get suggestions:', error);
      return [];
    }
  }

  /**
   * Get index stats
   */
  async getStats(): Promise<any> {
    if (!this.isAvailable || !this.productIndex) {
      return null;
    }

    try {
      const stats = await this.productIndex.getStats();
      return stats;
    } catch (error) {
      this.logger.error('Failed to get stats:', error);
      return null;
    }
  }

  /**
   * Process facet distribution
   */
  private processFacets(
    facetDistribution: Record<string, Record<string, number>>,
  ): FacetDistribution {
    const facets: FacetDistribution = {};

    for (const [key, value] of Object.entries(facetDistribution)) {
      facets[key] = Object.entries(value).map(([label, count]) => ({
        value: label,
        count,
      }));
    }

    return facets;
  }

  /**
   * Transform Prisma product to searchable format
   */
  static transformProduct(product: any): SearchableProduct {
    return {
      id: product.id,
      vendorId: product.vendorId,
      categoryId: product.categoryId,
      name: product.name,
      slug: product.slug,
      description: product.description,
      shortDescription: product.shortDescription || '',
      sku: product.sku,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      stock: product.stock,
      status: product.status,
      images: Array.isArray(product.images) ? product.images : [],
      tags: product.tags || [],
      isFeatured: product.isFeatured,
      isOnSale: product.isOnSale,
      rating: product.rating,
      reviewCount: product.reviewCount,
      salesCount: product.salesCount,
      viewCount: product.viewCount,
      vendorBusinessName: product.vendor?.businessName || '',
      vendorSlug: product.vendor?.slug || '',
      categoryName: product.category?.name || '',
      categorySlug: product.category?.slug || '',
      createdAt: product.createdAt ? new Date(product.createdAt).getTime() : Date.now(),
      updatedAt: product.updatedAt ? new Date(product.updatedAt).getTime() : Date.now(),
    };
  }
}
