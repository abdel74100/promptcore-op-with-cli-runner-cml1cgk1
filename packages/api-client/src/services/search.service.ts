/**
 * Search Service - Handles search API calls
 */

import { ApiClient } from '../core/client';
import {
  SearchParams,
  SearchResult,
  ProductSearchResult,
} from '../types';

export class SearchService {
  constructor(private client: ApiClient) {}

  /**
   * Search products
   */
  async searchProducts(params: SearchParams): Promise<SearchResult<ProductSearchResult>> {
    const response = await this.client.request<SearchResult<ProductSearchResult>>(
      '/search/products',
      {
        params: params as any,
      }
    );
    return response.data;
  }

  /**
   * Get search suggestions/autocomplete
   */
  async getSuggestions(query: string, limit: number = 5): Promise<string[]> {
    const response = await this.client.request<string[]>('/search/suggestions', {
      params: { q: query, limit },
    });
    return response.data;
  }

  /**
   * Get popular search terms
   */
  async getPopularSearches(limit: number = 10): Promise<string[]> {
    const response = await this.client.request<string[]>('/search/popular', {
      params: { limit },
    });
    return response.data;
  }

  /**
   * Get search facets for filtering
   */
  async getSearchFacets(query: string): Promise<{
    categories: Record<string, number>;
    vendors: Record<string, number>;
    priceRanges: Record<string, number>;
    tags: Record<string, number>;
  }> {
    const response = await this.client.request('/search/facets', {
      params: { q: query },
    });
    return response.data;
  }

  /**
   * Track search event (analytics)
   */
  async trackSearch(query: string, resultsCount: number): Promise<void> {
    await this.client.request('/search/track', {
      method: 'POST',
      body: JSON.stringify({ query, resultsCount }),
    });
  }
}
