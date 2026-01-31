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
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { CouponsService } from './coupons.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import {
  CreateCouponDto,
  UpdateCouponDto,
  ValidateCouponDto,
  CouponResponseDto,
  QueryCouponsDto,
  CouponValidationResultDto,
} from './dto';

@ApiTags('Coupons')
@Controller('coupons')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all coupons (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Coupons retrieved successfully',
    type: [CouponResponseDto],
  })
  async findAll(@Query() query: QueryCouponsDto): Promise<{
    data: CouponResponseDto[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    return this.couponsService.findAll(query);
  }

  @Get('active')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get active coupons available for use' })
  @ApiResponse({
    status: 200,
    description: 'Active coupons retrieved successfully',
    type: [CouponResponseDto],
  })
  async findActiveCoupons(): Promise<CouponResponseDto[]> {
    return this.couponsService.findActiveCoupons();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get coupon by ID (Admin only)' })
  @ApiParam({ name: 'id', description: 'Coupon ID' })
  @ApiResponse({
    status: 200,
    description: 'Coupon retrieved successfully',
    type: CouponResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Coupon not found' })
  async findOne(@Param('id') id: string): Promise<CouponResponseDto> {
    return this.couponsService.findOne(id);
  }

  @Get('code/:code')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get coupon by code' })
  @ApiParam({ name: 'code', description: 'Coupon code' })
  @ApiResponse({
    status: 200,
    description: 'Coupon retrieved successfully',
    type: CouponResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Coupon not found' })
  async findByCode(@Param('code') code: string): Promise<CouponResponseDto> {
    return this.couponsService.findByCode(code.toUpperCase());
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new coupon (Admin only)' })
  @ApiResponse({
    status: 201,
    description: 'Coupon created successfully',
    type: CouponResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - invalid data or duplicate code' })
  async create(
    @Body() createCouponDto: CreateCouponDto,
  ): Promise<CouponResponseDto> {
    return this.couponsService.create(createCouponDto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update coupon (Admin only)' })
  @ApiParam({ name: 'id', description: 'Coupon ID' })
  @ApiResponse({
    status: 200,
    description: 'Coupon updated successfully',
    type: CouponResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Coupon not found' })
  async update(
    @Param('id') id: string,
    @Body() updateCouponDto: UpdateCouponDto,
  ): Promise<CouponResponseDto> {
    return this.couponsService.update(id, updateCouponDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete coupon (Admin only)' })
  @ApiParam({ name: 'id', description: 'Coupon ID' })
  @ApiResponse({ status: 204, description: 'Coupon deleted successfully' })
  @ApiResponse({ status: 404, description: 'Coupon not found' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.couponsService.remove(id);
  }

  @Post('validate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validate a coupon code for the current cart' })
  @ApiResponse({
    status: 200,
    description: 'Coupon validation result',
    type: CouponValidationResultDto,
  })
  @ApiResponse({ status: 404, description: 'Coupon not found' })
  async validateCoupon(
    @Request() req,
    @Body() validateCouponDto: ValidateCouponDto,
  ): Promise<CouponValidationResultDto> {
    return this.couponsService.validateCoupon(req.user.id, validateCouponDto);
  }

  @Post('apply')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Apply a coupon to the cart' })
  @ApiResponse({
    status: 200,
    description: 'Coupon applied successfully',
    schema: {
      type: 'object',
      properties: {
        couponId: { type: 'string' },
        code: { type: 'string' },
        discountAmount: { type: 'number' },
        newTotal: { type: 'number' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Coupon cannot be applied' })
  async applyCoupon(
    @Request() req,
    @Body() validateCouponDto: ValidateCouponDto,
  ): Promise<{
    couponId: string;
    code: string;
    discountAmount: number;
    newTotal: number;
  }> {
    return this.couponsService.applyCoupon(req.user.id, validateCouponDto);
  }

  @Post(':id/deactivate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate a coupon (Admin only)' })
  @ApiParam({ name: 'id', description: 'Coupon ID' })
  @ApiResponse({
    status: 200,
    description: 'Coupon deactivated successfully',
    type: CouponResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Coupon not found' })
  async deactivate(@Param('id') id: string): Promise<CouponResponseDto> {
    return this.couponsService.deactivate(id);
  }

  @Post(':id/activate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate a coupon (Admin only)' })
  @ApiParam({ name: 'id', description: 'Coupon ID' })
  @ApiResponse({
    status: 200,
    description: 'Coupon activated successfully',
    type: CouponResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Coupon not found' })
  async activate(@Param('id') id: string): Promise<CouponResponseDto> {
    return this.couponsService.activate(id);
  }

  @Get(':id/usage-stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get coupon usage statistics (Admin only)' })
  @ApiParam({ name: 'id', description: 'Coupon ID' })
  @ApiResponse({
    status: 200,
    description: 'Coupon usage statistics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalUses: { type: 'number' },
        uniqueUsers: { type: 'number' },
        totalDiscountGiven: { type: 'number' },
        averageOrderValue: { type: 'number' },
        remainingUses: { type: 'number', nullable: true },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Coupon not found' })
  async getUsageStats(@Param('id') id: string): Promise<{
    totalUses: number;
    uniqueUsers: number;
    totalDiscountGiven: number;
    averageOrderValue: number;
    remainingUses: number | null;
  }> {
    return this.couponsService.getUsageStats(id);
  }
}
