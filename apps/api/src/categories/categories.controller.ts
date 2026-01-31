import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  QueryCategoriesDto,
  CategoryResponseDto,
  MoveCategoryDto,
  ReorderCategoriesDto,
} from './dto';

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  // Public endpoints
  @Get('public')
  @ApiOperation({ summary: 'Get all active categories (public)' })
  @ApiResponse({ status: 200, description: 'Categories retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'parentId', required: false, type: String })
  @ApiQuery({ name: 'includeChildren', required: false, type: Boolean })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  async findAllPublic(@Query() query: QueryCategoriesDto) {
    return this.categoriesService.findAllPublic(query);
  }

  @Get('public/tree')
  @ApiOperation({ summary: 'Get category tree (public)' })
  @ApiResponse({ status: 200, description: 'Category tree retrieved successfully' })
  async getCategoryTreePublic() {
    return this.categoriesService.getCategoryTree();
  }

  @Get('public/root')
  @ApiOperation({ summary: 'Get root categories (public)' })
  @ApiResponse({ status: 200, description: 'Root categories retrieved successfully' })
  async getRootCategoriesPublic() {
    return this.categoriesService.getRootCategories();
  }

  @Get('public/:slug')
  @ApiOperation({ summary: 'Get category by slug (public)' })
  @ApiResponse({ status: 200, description: 'Category retrieved successfully', type: CategoryResponseDto })
  async findBySlugPublic(@Param('slug') slug: string) {
    return this.categoriesService.findBySlugPublic(slug);
  }

  @Get('public/:id/children')
  @ApiOperation({ summary: 'Get category children (public)' })
  @ApiResponse({ status: 200, description: 'Category children retrieved successfully' })
  async getCategoryChildrenPublic(@Param('id') id: string) {
    return this.categoriesService.getCategoryChildren(id);
  }

  @Get('public/:id/ancestors')
  @ApiOperation({ summary: 'Get category ancestors/breadcrumb (public)' })
  @ApiResponse({ status: 200, description: 'Category ancestors retrieved successfully' })
  async getCategoryAncestorsPublic(@Param('id') id: string) {
    return this.categoriesService.getCategoryAncestors(id);
  }

  // Admin-only endpoints
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all categories (admin)' })
  @ApiResponse({ status: 200, description: 'Categories retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiQuery({ name: 'parentId', required: false, type: String })
  @ApiQuery({ name: 'includeChildren', required: false, type: Boolean })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  async findAll(@Query() query: QueryCategoriesDto) {
    return this.categoriesService.findAll(query);
  }

  @Get('tree')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get full category tree (admin)' })
  @ApiResponse({ status: 200, description: 'Category tree retrieved successfully' })
  async getCategoryTree() {
    return this.categoriesService.getCategoryTree(false);
  }

  @Get('root')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get root categories (admin)' })
  @ApiResponse({ status: 200, description: 'Root categories retrieved successfully' })
  async getRootCategories() {
    return this.categoriesService.getRootCategories(false);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get category by ID (admin)' })
  @ApiResponse({ status: 200, description: 'Category retrieved successfully', type: CategoryResponseDto })
  async findById(@Param('id') id: string) {
    return this.categoriesService.findById(id);
  }

  @Get(':id/children')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get category children (admin)' })
  @ApiResponse({ status: 200, description: 'Category children retrieved successfully' })
  async getCategoryChildren(@Param('id') id: string) {
    return this.categoriesService.getCategoryChildren(id, false);
  }

  @Get(':id/ancestors')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get category ancestors/breadcrumb (admin)' })
  @ApiResponse({ status: 200, description: 'Category ancestors retrieved successfully' })
  async getCategoryAncestors(@Param('id') id: string) {
    return this.categoriesService.getCategoryAncestors(id);
  }

  @Get(':id/descendants')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all category descendants (admin)' })
  @ApiResponse({ status: 200, description: 'Category descendants retrieved successfully' })
  async getCategoryDescendants(@Param('id') id: string) {
    return this.categoriesService.getCategoryDescendants(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new category' })
  @ApiResponse({ status: 201, description: 'Category created successfully', type: CategoryResponseDto })
  async create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoriesService.create(createCategoryDto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update category' })
  @ApiResponse({ status: 200, description: 'Category updated successfully', type: CategoryResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, updateCategoryDto);
  }

  @Put(':id/move')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Move category to a new parent' })
  @ApiResponse({ status: 200, description: 'Category moved successfully', type: CategoryResponseDto })
  async moveCategory(
    @Param('id') id: string,
    @Body() moveCategoryDto: MoveCategoryDto,
  ) {
    return this.categoriesService.moveCategory(id, moveCategoryDto.parentId);
  }

  @Put(':id/activate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate category' })
  @ApiResponse({ status: 200, description: 'Category activated successfully' })
  async activate(@Param('id') id: string) {
    return this.categoriesService.updateStatus(id, true);
  }

  @Put(':id/deactivate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate category' })
  @ApiResponse({ status: 200, description: 'Category deactivated successfully' })
  async deactivate(@Param('id') id: string) {
    return this.categoriesService.updateStatus(id, false);
  }

  @Post('reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reorder categories' })
  @ApiResponse({ status: 200, description: 'Categories reordered successfully' })
  async reorderCategories(@Body() reorderDto: ReorderCategoriesDto) {
    return this.categoriesService.reorderCategories(reorderDto.categories);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete category' })
  @ApiResponse({ status: 204, description: 'Category deleted successfully' })
  async delete(@Param('id') id: string) {
    await this.categoriesService.delete(id);
  }

  @Get(':id/products/count')
  @ApiOperation({ summary: 'Get product count for category and descendants' })
  @ApiResponse({ status: 200, description: 'Product count retrieved successfully' })
  async getProductCount(@Param('id') id: string) {
    return this.categoriesService.getProductCount(id);
  }

  @Get('slug/:slug/validate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Validate category slug uniqueness' })
  @ApiResponse({ status: 200, description: 'Slug validation result' })
  async validateSlug(@Param('slug') slug: string, @Query('excludeId') excludeId?: string) {
    const isAvailable = await this.categoriesService.isSlugAvailable(slug, excludeId);
    return { slug, isAvailable };
  }
}
