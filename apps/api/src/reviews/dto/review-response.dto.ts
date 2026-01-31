import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReviewStatus } from '@prisma/client';

export class ReviewUserDto {
  @ApiProperty({ example: 'clxxx123456789' })
  id: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.jpg' })
  avatar?: string;
}

export class ReviewProductDto {
  @ApiProperty({ example: 'clxxx987654321' })
  id: string;

  @ApiProperty({ example: 'Handcrafted Leather Bag' })
  name: string;

  @ApiProperty({ example: 'handcrafted-leather-bag' })
  slug: string;

  @ApiPropertyOptional({ example: 'https://example.com/product.jpg' })
  image?: string;
}

export class ReviewResponseDto {
  @ApiProperty({ example: 'clxxx111222333' })
  id: string;

  @ApiProperty({ example: 'clxxx123456789' })
  userId: string;

  @ApiProperty({ example: 'clxxx987654321' })
  productId: string;

  @ApiProperty({ example: 5 })
  rating: number;

  @ApiPropertyOptional({ example: 'Excellent product!' })
  title?: string;

  @ApiPropertyOptional({ example: 'This product exceeded my expectations.' })
  comment?: string;

  @ApiProperty({ enum: ReviewStatus, example: ReviewStatus.APPROVED })
  status: ReviewStatus;

  @ApiProperty({ example: true })
  isVerifiedPurchase: boolean;

  @ApiProperty({
    example: ['https://example.com/review-image-1.jpg'],
    type: [String],
  })
  images: string[];

  @ApiProperty({ example: 0 })
  helpfulCount: number;

  @ApiPropertyOptional({ example: '2024-01-15T10:30:00Z' })
  moderatedAt?: Date;

  @ApiPropertyOptional({ example: 'Contains inappropriate content' })
  rejectionReason?: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00Z' })
  updatedAt: Date;

  @ApiPropertyOptional({ type: ReviewUserDto })
  user?: ReviewUserDto;

  @ApiPropertyOptional({ type: ReviewProductDto })
  product?: ReviewProductDto;
}

export class ReviewStatsDto {
  @ApiProperty({ example: 4.5 })
  averageRating: number;

  @ApiProperty({ example: 150 })
  totalReviews: number;

  @ApiProperty({ type: 'object', example: { 5: 100, 4: 30, 3: 10, 2: 5, 1: 5 } })
  ratingDistribution: Record<number, number>;

  @ApiProperty({ example: 120 })
  verifiedPurchases: number;

  @ApiProperty({ example: 50 })
  withImages: number;
}
