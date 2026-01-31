import { ApiProperty } from '@nestjs/swagger';

export class SearchFacetValueDto {
  @ApiProperty({ example: 'Electronics' })
  value: string;

  @ApiProperty({ example: 42 })
  count: number;
}

export class SearchFacetsDto {
  @ApiProperty({ type: [SearchFacetValueDto] })
  categories?: SearchFacetValueDto[];

  @ApiProperty({ type: [SearchFacetValueDto] })
  vendors?: SearchFacetValueDto[];

  @ApiProperty({ type: [SearchFacetValueDto] })
  tags?: SearchFacetValueDto[];

  @ApiProperty({
    example: { min: 10.99, max: 999.99 },
  })
  priceRange?: {
    min: number;
    max: number;
  };
}

export class SearchMetadataDto {
  @ApiProperty({ example: 'laptop' })
  query: string;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 156 })
  total: number;

  @ApiProperty({ example: 8 })
  totalPages: number;

  @ApiProperty({ example: 23 })
  processingTimeMs: number;

  @ApiProperty({ example: false })
  isFallback: boolean;
}

export class ProductSearchResultDto {
  @ApiProperty({ example: 'prod_123' })
  id: string;

  @ApiProperty({ example: 'vendor_123' })
  vendorId: string;

  @ApiProperty({ example: 'TechStore' })
  vendorName: string;

  @ApiProperty({ example: 'cat_123' })
  categoryId: string;

  @ApiProperty({ example: 'Laptops' })
  categoryName: string;

  @ApiProperty({ example: 'Gaming Laptop XYZ' })
  name: string;

  @ApiProperty({ example: 'gaming-laptop-xyz' })
  slug: string;

  @ApiProperty({ example: 'High-performance gaming laptop with RGB keyboard' })
  shortDescription: string;

  @ApiProperty({ example: 'SKU-12345' })
  sku: string;

  @ApiProperty({ example: 899.99 })
  price: number;

  @ApiProperty({ example: 1099.99, nullable: true })
  compareAtPrice?: number;

  @ApiProperty({ example: 15 })
  stock: number;

  @ApiProperty({ example: 'ACTIVE' })
  status: string;

  @ApiProperty({ example: ['https://example.com/image1.jpg'] })
  images: string[];

  @ApiProperty({ example: ['gaming', 'laptop', 'rgb'] })
  tags: string[];

  @ApiProperty({ example: true })
  isFeatured: boolean;

  @ApiProperty({ example: false })
  isOnSale: boolean;

  @ApiProperty({ example: 4.5 })
  rating: number;

  @ApiProperty({ example: 128 })
  reviewCount: number;

  @ApiProperty({ example: 245 })
  salesCount: number;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: 0.95, description: 'Relevance score (0-1)' })
  _score?: number;
}

export class SearchResponseDto {
  @ApiProperty({ type: [ProductSearchResultDto] })
  results: ProductSearchResultDto[];

  @ApiProperty({ type: SearchMetadataDto })
  metadata: SearchMetadataDto;

  @ApiProperty({ type: SearchFacetsDto })
  facets: SearchFacetsDto;
}

export class SearchSuggestionDto {
  @ApiProperty({ example: 'laptop' })
  query: string;

  @ApiProperty({ example: 156 })
  count: number;
}

export class SearchSuggestionsResponseDto {
  @ApiProperty({ type: [SearchSuggestionDto] })
  suggestions: SearchSuggestionDto[];
}
