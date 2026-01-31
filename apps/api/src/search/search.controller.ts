import {
  Controller,
  Get,
  Query,
  UseGuards,
  Post,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { SearchService } from './search.service';
import { SearchQueryDto, SearchResponseDto } from './dto';
import { Public } from '../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get('products')
  @Public()
  @ApiOperation({ summary: 'Search products with advanced filters (Public)' })
  @ApiResponse({
    status: 200,
    description: 'Search results retrieved successfully',
    type: SearchResponseDto,
  })
  async searchProducts(@Query() query: SearchQueryDto) {
    return this.searchService.searchProducts(query);
  }

  @Get('autocomplete')
  @Public()
  @ApiOperation({ summary: 'Get autocomplete suggestions (Public)' })
  @ApiResponse({
    status: 200,
    description: 'Autocomplete suggestions retrieved successfully',
  })
  async autocomplete(@Query('q') q: string, @Query('limit') limit?: number) {
    return this.searchService.autocomplete(q, limit || 10);
  }

  @Get('suggestions')
  @Public()
  @ApiOperation({ summary: 'Get search suggestions based on query (Public)' })
  @ApiResponse({
    status: 200,
    description: 'Search suggestions retrieved successfully',
  })
  async getSuggestions(@Query('q') q: string) {
    return this.searchService.getSuggestions(q);
  }

  @Post('reindex')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reindex all products (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Products reindexed successfully',
  })
  async reindexProducts() {
    return this.searchService.reindexAllProducts();
  }

  @Post('index/:productId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Index a single product (Vendor/Admin)' })
  @ApiResponse({
    status: 200,
    description: 'Product indexed successfully',
  })
  async indexProduct(@Param('productId', ParseUUIDPipe) productId: string) {
    return this.searchService.indexProduct(productId);
  }

  @Get('facets')
  @Public()
  @ApiOperation({ summary: 'Get available facets for filtering (Public)' })
  @ApiResponse({
    status: 200,
    description: 'Facets retrieved successfully',
  })
  async getFacets(@Query('categoryId') categoryId?: string) {
    return this.searchService.getFacets(categoryId);
  }

  @Get('popular')
  @Public()
  @ApiOperation({ summary: 'Get popular search queries (Public)' })
  @ApiResponse({
    status: 200,
    description: 'Popular searches retrieved successfully',
  })
  async getPopularSearches(@Query('limit') limit?: number) {
    return this.searchService.getPopularSearches(limit || 10);
  }
}
