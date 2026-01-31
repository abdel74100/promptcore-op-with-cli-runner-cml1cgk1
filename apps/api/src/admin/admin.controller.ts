import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole, User } from '@prisma/client';
import {
  AdminDashboardStatsDto,
  ModerateVendorDto,
  ModerateProductDto,
  ModerateReviewDto,
  ModerateUserDto,
  QueryModerationItemsDto,
  UpdateCommissionRateDto,
  PlatformAnalyticsDto,
  BulkActionDto,
} from './dto';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ============================================================================
  // Dashboard & Analytics
  // ============================================================================

  @Get('dashboard/stats')
  @ApiOperation({ summary: 'Get admin dashboard statistics' })
  @ApiResponse({
    status: 200,
    description: 'Dashboard statistics retrieved successfully',
    type: AdminDashboardStatsDto,
  })
  async getDashboardStats(@CurrentUser() user: User) {
    return this.adminService.getDashboardStats();
  }

  @Get('analytics/platform')
  @ApiOperation({ summary: 'Get platform-wide analytics' })
  @ApiResponse({
    status: 200,
    description: 'Platform analytics retrieved successfully',
    type: PlatformAnalyticsDto,
  })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiQuery({ name: 'period', required: false, enum: ['day', 'week', 'month', 'year'] })
  async getPlatformAnalytics(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('period') period: 'day' | 'week' | 'month' | 'year' = 'month',
  ) {
    return this.adminService.getPlatformAnalytics({
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      period,
    });
  }

  @Get('analytics/revenue')
  @ApiOperation({ summary: 'Get revenue analytics' })
  @ApiResponse({ status: 200, description: 'Revenue analytics retrieved successfully' })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  async getRevenueAnalytics(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.adminService.getRevenueAnalytics({
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
  }

  // ============================================================================
  // Vendor Moderation
  // ============================================================================

  @Get('vendors/pending')
  @ApiOperation({ summary: 'Get vendors pending approval' })
  @ApiResponse({ status: 200, description: 'Pending vendors retrieved successfully' })
  async getPendingVendors(@Query() query: QueryModerationItemsDto) {
    return this.adminService.getPendingVendors(query);
  }

  @Post('vendors/:vendorId/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve vendor application' })
  @ApiResponse({ status: 200, description: 'Vendor approved successfully' })
  async approveVendor(
    @Param('vendorId') vendorId: string,
    @CurrentUser() user: User,
    @Body() moderateDto?: ModerateVendorDto,
  ) {
    return this.adminService.approveVendor(vendorId, user.id, moderateDto);
  }

  @Post('vendors/:vendorId/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject vendor application' })
  @ApiResponse({ status: 200, description: 'Vendor rejected successfully' })
  async rejectVendor(
    @Param('vendorId') vendorId: string,
    @CurrentUser() user: User,
    @Body() moderateDto: ModerateVendorDto,
  ) {
    return this.adminService.rejectVendor(vendorId, user.id, moderateDto);
  }

  @Post('vendors/:vendorId/suspend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suspend vendor account' })
  @ApiResponse({ status: 200, description: 'Vendor suspended successfully' })
  async suspendVendor(
    @Param('vendorId') vendorId: string,
    @CurrentUser() user: User,
    @Body() moderateDto: ModerateVendorDto,
  ) {
    return this.adminService.suspendVendor(vendorId, user.id, moderateDto);
  }

  @Post('vendors/:vendorId/reactivate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reactivate suspended vendor' })
  @ApiResponse({ status: 200, description: 'Vendor reactivated successfully' })
  async reactivateVendor(
    @Param('vendorId') vendorId: string,
    @CurrentUser() user: User,
  ) {
    return this.adminService.reactivateVendor(vendorId, user.id);
  }

  @Patch('vendors/:vendorId/commission')
  @ApiOperation({ summary: 'Update vendor commission rate' })
  @ApiResponse({ status: 200, description: 'Commission rate updated successfully' })
  async updateVendorCommission(
    @Param('vendorId') vendorId: string,
    @Body() updateCommissionDto: UpdateCommissionRateDto,
    @CurrentUser() user: User,
  ) {
    return this.adminService.updateVendorCommission(
      vendorId,
      updateCommissionDto.commissionRate,
      user.id,
    );
  }

  @Get('vendors/:vendorId/documents')
  @ApiOperation({ summary: 'Get vendor documents for verification' })
  @ApiResponse({ status: 200, description: 'Vendor documents retrieved successfully' })
  async getVendorDocuments(@Param('vendorId') vendorId: string) {
    return this.adminService.getVendorDocuments(vendorId);
  }

  @Post('vendors/:vendorId/documents/:documentId/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify vendor document' })
  @ApiResponse({ status: 200, description: 'Document verified successfully' })
  async verifyVendorDocument(
    @Param('vendorId') vendorId: string,
    @Param('documentId') documentId: string,
    @CurrentUser() user: User,
  ) {
    return this.adminService.verifyVendorDocument(vendorId, documentId, user.id);
  }

  @Post('vendors/:vendorId/documents/:documentId/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject vendor document' })
  @ApiResponse({ status: 200, description: 'Document rejected successfully' })
  async rejectVendorDocument(
    @Param('vendorId') vendorId: string,
    @Param('documentId') documentId: string,
    @Body('reason') reason: string,
    @CurrentUser() user: User,
  ) {
    return this.adminService.rejectVendorDocument(vendorId, documentId, reason, user.id);
  }

  // ============================================================================
  // Product Moderation
  // ============================================================================

  @Get('products/pending')
  @ApiOperation({ summary: 'Get products pending approval' })
  @ApiResponse({ status: 200, description: 'Pending products retrieved successfully' })
  async getPendingProducts(@Query() query: QueryModerationItemsDto) {
    return this.adminService.getPendingProducts(query);
  }

  @Get('products/flagged')
  @ApiOperation({ summary: 'Get flagged products' })
  @ApiResponse({ status: 200, description: 'Flagged products retrieved successfully' })
  async getFlaggedProducts(@Query() query: QueryModerationItemsDto) {
    return this.adminService.getFlaggedProducts(query);
  }

  @Post('products/:productId/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve product' })
  @ApiResponse({ status: 200, description: 'Product approved successfully' })
  async approveProduct(
    @Param('productId') productId: string,
    @CurrentUser() user: User,
    @Body() moderateDto?: ModerateProductDto,
  ) {
    return this.adminService.approveProduct(productId, user.id, moderateDto);
  }

  @Post('products/:productId/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject product' })
  @ApiResponse({ status: 200, description: 'Product rejected successfully' })
  async rejectProduct(
    @Param('productId') productId: string,
    @CurrentUser() user: User,
    @Body() moderateDto: ModerateProductDto,
  ) {
    return this.adminService.rejectProduct(productId, user.id, moderateDto);
  }

  @Post('products/:productId/flag')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Flag product for review' })
  @ApiResponse({ status: 200, description: 'Product flagged successfully' })
  async flagProduct(
    @Param('productId') productId: string,
    @CurrentUser() user: User,
    @Body() moderateDto: ModerateProductDto,
  ) {
    return this.adminService.flagProduct(productId, user.id, moderateDto);
  }

  @Delete('products/:productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete product (super admin only)' })
  @ApiResponse({ status: 204, description: 'Product deleted successfully' })
  async deleteProduct(
    @Param('productId') productId: string,
    @CurrentUser() user: User,
  ) {
    await this.adminService.deleteProduct(productId, user.id);
  }

  // ============================================================================
  // Review Moderation
  // ============================================================================

  @Get('reviews/pending')
  @ApiOperation({ summary: 'Get reviews pending moderation' })
  @ApiResponse({ status: 200, description: 'Pending reviews retrieved successfully' })
  async getPendingReviews(@Query() query: QueryModerationItemsDto) {
    return this.adminService.getPendingReviews(query);
  }

  @Get('reviews/flagged')
  @ApiOperation({ summary: 'Get flagged reviews' })
  @ApiResponse({ status: 200, description: 'Flagged reviews retrieved successfully' })
  async getFlaggedReviews(@Query() query: QueryModerationItemsDto) {
    return this.adminService.getFlaggedReviews(query);
  }

  @Post('reviews/:reviewId/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve review' })
  @ApiResponse({ status: 200, description: 'Review approved successfully' })
  async approveReview(
    @Param('reviewId') reviewId: string,
    @CurrentUser() user: User,
  ) {
    return this.adminService.approveReview(reviewId, user.id);
  }

  @Post('reviews/:reviewId/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject/hide review' })
  @ApiResponse({ status: 200, description: 'Review rejected successfully' })
  async rejectReview(
    @Param('reviewId') reviewId: string,
    @CurrentUser() user: User,
    @Body() moderateDto: ModerateReviewDto,
  ) {
    return this.adminService.rejectReview(reviewId, user.id, moderateDto);
  }

  @Delete('reviews/:reviewId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete review (super admin only)' })
  @ApiResponse({ status: 204, description: 'Review deleted successfully' })
  async deleteReview(
    @Param('reviewId') reviewId: string,
    @CurrentUser() user: User,
  ) {
    await this.adminService.deleteReview(reviewId, user.id);
  }

  // ============================================================================
  // User Moderation
  // ============================================================================

  @Get('users')
  @ApiOperation({ summary: 'Get all users with filtering' })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'role', required: false, enum: UserRole })
  @ApiQuery({ name: 'status', required: false, type: String })
  async getUsers(@Query() query: QueryModerationItemsDto) {
    return this.adminService.getUsers(query);
  }

  @Get('users/:userId')
  @ApiOperation({ summary: 'Get user details' })
  @ApiResponse({ status: 200, description: 'User details retrieved successfully' })
  async getUserDetails(@Param('userId') userId: string) {
    return this.adminService.getUserDetails(userId);
  }

  @Post('users/:userId/suspend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suspend user account' })
  @ApiResponse({ status: 200, description: 'User suspended successfully' })
  async suspendUser(
    @Param('userId') userId: string,
    @CurrentUser() user: User,
    @Body() moderateDto: ModerateUserDto,
  ) {
    return this.adminService.suspendUser(userId, user.id, moderateDto);
  }

  @Post('users/:userId/reactivate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reactivate suspended user' })
  @ApiResponse({ status: 200, description: 'User reactivated successfully' })
  async reactivateUser(
    @Param('userId') userId: string,
    @CurrentUser() user: User,
  ) {
    return this.adminService.reactivateUser(userId, user.id);
  }

  @Patch('users/:userId/role')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update user role (super admin only)' })
  @ApiResponse({ status: 200, description: 'User role updated successfully' })
  async updateUserRole(
    @Param('userId') userId: string,
    @Body('role') role: UserRole,
    @CurrentUser() user: User,
  ) {
    return this.adminService.updateUserRole(userId, role, user.id);
  }

  @Delete('users/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete user account (super admin only)' })
  @ApiResponse({ status: 204, description: 'User deleted successfully' })
  async deleteUser(
    @Param('userId') userId: string,
    @CurrentUser() user: User,
  ) {
    await this.adminService.deleteUser(userId, user.id);
  }

  // ============================================================================
  // Order Management
  // ============================================================================

  @Get('orders')
  @ApiOperation({ summary: 'Get all orders with filtering' })
  @ApiResponse({ status: 200, description: 'Orders retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  async getOrders(@Query() query: QueryModerationItemsDto) {
    return this.adminService.getOrders(query);
  }

  @Get('orders/:orderId')
  @ApiOperation({ summary: 'Get order details' })
  @ApiResponse({ status: 200, description: 'Order details retrieved successfully' })
  async getOrderDetails(@Param('orderId') orderId: string) {
    return this.adminService.getOrderDetails(orderId);
  }

  @Post('orders/:orderId/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel order (admin override)' })
  @ApiResponse({ status: 200, description: 'Order cancelled successfully' })
  async cancelOrder(
    @Param('orderId') orderId: string,
    @Body('reason') reason: string,
    @CurrentUser() user: User,
  ) {
    return this.adminService.cancelOrder(orderId, reason, user.id);
  }

  // ============================================================================
  // Bulk Actions
  // ============================================================================

  @Post('bulk/approve-vendors')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk approve vendors' })
  @ApiResponse({ status: 200, description: 'Vendors approved successfully' })
  async bulkApproveVendors(
    @Body() bulkActionDto: BulkActionDto,
    @CurrentUser() user: User,
  ) {
    return this.adminService.bulkApproveVendors(bulkActionDto.ids, user.id);
  }

  @Post('bulk/approve-products')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk approve products' })
  @ApiResponse({ status: 200, description: 'Products approved successfully' })
  async bulkApproveProducts(
    @Body() bulkActionDto: BulkActionDto,
    @CurrentUser() user: User,
  ) {
    return this.adminService.bulkApproveProducts(bulkActionDto.ids, user.id);
  }

  @Post('bulk/approve-reviews')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk approve reviews' })
  @ApiResponse({ status: 200, description: 'Reviews approved successfully' })
  async bulkApproveReviews(
    @Body() bulkActionDto: BulkActionDto,
    @CurrentUser() user: User,
  ) {
    return this.adminService.bulkApproveReviews(bulkActionDto.ids, user.id);
  }

  @Delete('bulk/delete-items')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Bulk delete items (super admin only)' })
  @ApiResponse({ status: 200, description: 'Items deleted successfully' })
  async bulkDeleteItems(
    @Body() bulkActionDto: BulkActionDto,
    @CurrentUser() user: User,
  ) {
    return this.adminService.bulkDeleteItems(
      bulkActionDto.ids,
      bulkActionDto.type,
      user.id,
    );
  }

  // ============================================================================
  // Activity Logs
  // ============================================================================

  @Get('activity-logs')
  @ApiOperation({ summary: 'Get platform activity logs' })
  @ApiResponse({ status: 200, description: 'Activity logs retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'userId', required: false, type: String })
  @ApiQuery({ name: 'action', required: false, type: String })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  async getActivityLogs(@Query() query: QueryModerationItemsDto) {
    return this.adminService.getActivityLogs(query);
  }

  @Get('activity-logs/:userId')
  @ApiOperation({ summary: 'Get activity logs for specific user' })
  @ApiResponse({ status: 200, description: 'User activity logs retrieved successfully' })
  async getUserActivityLogs(
    @Param('userId') userId: string,
    @Query() query: QueryModerationItemsDto,
  ) {
    return this.adminService.getUserActivityLogs(userId, query);
  }
}
