import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CategoryResponseDto {
  @ApiProperty({
    description: 'Category ID',
    example: 'clx123456789',
  })
  id: string;

  @ApiProperty({
    description: 'Category name',
    example: 'Electronics',
  })
  name: string;

  @ApiProperty({
    description: 'Category URL-friendly slug',
    example: 'electronics',
  })
  slug: string;

  @ApiPropertyOptional({
    description: 'Category description',
    example: 'Electronic devices and accessories',
  })
  description?: string;

  @ApiPropertyOptional({
    description: 'Category image URL',
    example: 'https://example.com/images/electronics.jpg',
  })
  image?: string;

  @ApiPropertyOptional({
    description: 'Parent category ID',
    example: 'clx987654321',
  })
  parentId?: string;

  @ApiProperty({
    description: 'Display order',
    example: 1,
  })
  order: number;

  @ApiProperty({
    description: 'Is category active',
    example: true,
  })
  isActive: boolean;

  @ApiPropertyOptional({
    description: 'Additional metadata',
    example: { featured: true, color: '#FF5733' },
  })
  metadata?: Record<string, any>;

  @ApiProperty({
    description: 'Creation date',
    example: '2024-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last update date',
    example: '2024-01-01T00:00:00.000Z',
  })
  updatedAt: Date;

  @ApiPropertyOptional({
    description: 'Parent category details',
    type: () => CategoryResponseDto,
  })
  parent?: CategoryResponseDto;

  @ApiPropertyOptional({
    description: 'Child categories',
    type: () => [CategoryResponseDto],
  })
  children?: CategoryResponseDto[];

  @ApiPropertyOptional({
    description: 'Number of products in category',
    example: 42,
  })
  productCount?: number;
}

export class CategoryTreeResponseDto extends CategoryResponseDto {
  @ApiProperty({
    description: 'Hierarchical level (0 = root)',
    example: 0,
  })
  level: number;

  @ApiProperty({
    description: 'Full path from root to this category',
    example: ['Electronics', 'Computers', 'Laptops'],
  })
  path: string[];

  @ApiPropertyOptional({
    description: 'Child categories (recursive)',
    type: () => [CategoryTreeResponseDto],
  })
  children?: CategoryTreeResponseDto[];
}
