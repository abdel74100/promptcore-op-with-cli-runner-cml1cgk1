import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import {
  CreateReviewDto,
  UpdateReviewDto,
  ModerateReviewDto,
  QueryReviewsDto,
  ReviewResponseDto,
} from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { IdParamDto } from '../common/dto';

@ApiTags('reviews')
@Controller({ path: 'reviews', version: '1' })
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a product review' })
  @ApiResponse({ status: 201, description: 'Review created successfully', type: ReviewResponseDto })
  async create(
    @Body() createReviewDto: CreateReviewDto,
    @CurrentUser() user: any,
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.create(createReviewDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all reviews with filtering and pagination' })
  @ApiResponse({ status: 200, description: 'Reviews retrieved successfully' })
  async findAll(@Query() query: QueryReviewsDto) {
    return this.reviewsService.findAll(query);
  }

  @Get('product/:productId')
  @ApiOperation({ summary: 'Get all reviews for a product' })
  @ApiResponse({ status: 200, description: 'Product reviews retrieved successfully' })
  async findByProduct(
    @Param('productId') productId: string,
    @Query() query: QueryReviewsDto,
  ) {
    return this.reviewsService.findByProduct(productId, query);
  }

  @Get('product/:productId/stats')
  @ApiOperation({ summary: 'Get review statistics for a product' })
  @ApiResponse({ status: 200, description: 'Review statistics retrieved successfully' })
  async getProductStats(@Param('productId') productId: string) {
    return this.reviewsService.getProductStats(productId);
  }

  @Get('vendor/:vendorId')
  @ApiOperation({ summary: 'Get all reviews for a vendor (across all their products)' })
  @ApiResponse({ status: 200, description: 'Vendor reviews retrieved successfully' })
  async findByVendor(
    @Param('vendorId') vendorId: string,
    @Query() query: QueryReviewsDto,
  ) {
    return this.reviewsService.findByVendor(vendorId, query);
  }

  @Get('vendor/:vendorId/stats')
  @ApiOperation({ summary: 'Get review statistics for a vendor' })
  @ApiResponse({ status: 200, description: 'Vendor review statistics retrieved successfully' })
  async getVendorStats(@Param('vendorId') vendorId: string) {
    return this.reviewsService.getVendorStats(vendorId);
  }

  @Get('user/my-reviews')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user reviews' })
  @ApiResponse({ status: 200, description: 'User reviews retrieved successfully' })
  async getMyReviews(
    @CurrentUser() user: any,
    @Query() query: QueryReviewsDto,
  ) {
    return this.reviewsService.findByUser(user.id, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get review by ID' })
  @ApiResponse({ status: 200, description: 'Review retrieved successfully', type: ReviewResponseDto })
  async findOne(@Param() params: IdParamDto): Promise<ReviewResponseDto> {
    return this.reviewsService.findOne(params.id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update own review' })
  @ApiResponse({ status: 200, description: 'Review updated successfully', type: ReviewResponseDto })
  async update(
    @Param() params: IdParamDto,
    @Body() updateReviewDto: UpdateReviewDto,
    @CurrentUser() user: any,
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.update(params.id, updateReviewDto, user.id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete own review' })
  @ApiResponse({ status: 204, description: 'Review deleted successfully' })
  async remove(
    @Param() params: IdParamDto,
    @CurrentUser() user: any,
  ): Promise<void> {
    await this.reviewsService.remove(params.id, user.id);
  }

  @Post(':id/moderate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Moderate a review (admin only)' })
  @ApiResponse({ status: 200, description: 'Review moderated successfully', type: ReviewResponseDto })
  async moderate(
    @Param() params: IdParamDto,
    @Body() moderateReviewDto: ModerateReviewDto,
    @CurrentUser() user: any,
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.moderate(params.id, moderateReviewDto, user.id);
  }

  @Post(':id/helpful')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark review as helpful' })
  @ApiResponse({ status: 200, description: 'Review marked as helpful' })
  async markHelpful(
    @Param() params: IdParamDto,
    @CurrentUser() user: any,
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.markHelpful(params.id, user.id);
  }

  @Delete(':id/helpful')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unmark review as helpful' })
  @ApiResponse({ status: 200, description: 'Review unmarked as helpful' })
  async unmarkHelpful(
    @Param() params: IdParamDto,
    @CurrentUser() user: any,
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.unmarkHelpful(params.id, user.id);
  }

  @Get('pending/moderation')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get pending reviews for moderation (admin only)' })
  @ApiResponse({ status: 200, description: 'Pending reviews retrieved successfully' })
  async getPendingReviews(@Query() query: QueryReviewsDto) {
    return this.reviewsService.findPendingReviews(query);
  }
}
