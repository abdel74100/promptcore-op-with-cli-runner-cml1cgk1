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
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiConsumes } from '@nestjs/swagger';
import { VendorsService } from './vendors.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole, VendorStatus, User } from '@prisma/client';
import {
  CreateVendorDto,
  UpdateVendorDto,
  QueryVendorsDto,
  UpdateVendorStatusDto,
  SubmitKycDto,
  ReviewKycDto,
  CreateBankAccountDto,
  UpdateBankAccountDto,
  VendorResponseDto,
} from './dto';

@ApiTags('vendors')
@Controller('vendors')
export class VendorsController {
  constructor(private readonly vendorsService: VendorsService) {}

  // Public endpoints
  @Get('public')
  @ApiOperation({ summary: 'Get all active vendors (public)' })
  @ApiResponse({ status: 200, description: 'Vendors retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'tier', required: false, type: String })
  @ApiQuery({ name: 'minRating', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  async findAllPublic(@Query() query: QueryVendorsDto) {
    return this.vendorsService.findAllPublic(query);
  }

  @Get('public/:slug')
  @ApiOperation({ summary: 'Get vendor by slug (public)' })
  @ApiResponse({ status: 200, description: 'Vendor retrieved successfully', type: VendorResponseDto })
  async findBySlugPublic(@Param('slug') slug: string) {
    return this.vendorsService.findBySlugPublic(slug);
  }

  // Authenticated endpoints
  @Get('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current vendor profile' })
  @ApiResponse({ status: 200, description: 'Vendor profile retrieved successfully', type: VendorResponseDto })
  async getCurrentVendor(@CurrentUser() user: User) {
    return this.vendorsService.findByUserId(user.id);
  }

  @Post('register')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Register as a vendor (onboarding step 1)' })
  @ApiResponse({ status: 201, description: 'Vendor registration initiated', type: VendorResponseDto })
  async register(
    @CurrentUser() user: User,
    @Body() createVendorDto: CreateVendorDto,
  ) {
    return this.vendorsService.create(user.id, createVendorDto);
  }

  @Put('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update vendor profile' })
  @ApiResponse({ status: 200, description: 'Vendor updated successfully', type: VendorResponseDto })
  async updateCurrentVendor(
    @CurrentUser() user: User,
    @Body() updateVendorDto: UpdateVendorDto,
  ) {
    return this.vendorsService.updateByUserId(user.id, updateVendorDto);
  }

  @Post('me/kyc/submit')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit KYC information (onboarding step 2)' })
  @ApiResponse({ status: 200, description: 'KYC submitted successfully' })
  async submitKyc(
    @CurrentUser() user: User,
    @Body() submitKycDto: SubmitKycDto,
  ) {
    return this.vendorsService.submitKyc(user.id, submitKycDto);
  }

  @Post('me/documents/upload')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload KYC document (onboarding step 3)' })
  @ApiResponse({ status: 201, description: 'Document uploaded successfully' })
  async uploadDocument(
    @CurrentUser() user: User,
    @UploadedFile() file: Express.Multer.File,
    @Body('type') type: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    if (!type) {
      throw new BadRequestException('Document type is required');
    }
    return this.vendorsService.uploadDocument(user.id, file, type);
  }

  @Get('me/documents')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get vendor documents' })
  @ApiResponse({ status: 200, description: 'Documents retrieved successfully' })
  async getDocuments(@CurrentUser() user: User) {
    return this.vendorsService.getDocuments(user.id);
  }

  @Delete('me/documents/:documentId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete document' })
  @ApiResponse({ status: 204, description: 'Document deleted successfully' })
  async deleteDocument(
    @CurrentUser() user: User,
    @Param('documentId') documentId: string,
  ) {
    await this.vendorsService.deleteDocument(user.id, documentId);
  }

  @Post('me/bank-accounts')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add bank account (onboarding step 4)' })
  @ApiResponse({ status: 201, description: 'Bank account added successfully' })
  async createBankAccount(
    @CurrentUser() user: User,
    @Body() createBankAccountDto: CreateBankAccountDto,
  ) {
    return this.vendorsService.createBankAccount(user.id, createBankAccountDto);
  }

  @Get('me/bank-accounts')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get vendor bank accounts' })
  @ApiResponse({ status: 200, description: 'Bank accounts retrieved successfully' })
  async getBankAccounts(@CurrentUser() user: User) {
    return this.vendorsService.getBankAccounts(user.id);
  }

  @Put('me/bank-accounts/:accountId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update bank account' })
  @ApiResponse({ status: 200, description: 'Bank account updated successfully' })
  async updateBankAccount(
    @CurrentUser() user: User,
    @Param('accountId') accountId: string,
    @Body() updateBankAccountDto: UpdateBankAccountDto,
  ) {
    return this.vendorsService.updateBankAccount(user.id, accountId, updateBankAccountDto);
  }

  @Delete('me/bank-accounts/:accountId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete bank account' })
  @ApiResponse({ status: 204, description: 'Bank account deleted successfully' })
  async deleteBankAccount(
    @CurrentUser() user: User,
    @Param('accountId') accountId: string,
  ) {
    await this.vendorsService.deleteBankAccount(user.id, accountId);
  }

  @Post('me/bank-accounts/:accountId/set-default')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Set bank account as default' })
  @ApiResponse({ status: 200, description: 'Default bank account set successfully' })
  async setDefaultBankAccount(
    @CurrentUser() user: User,
    @Param('accountId') accountId: string,
  ) {
    return this.vendorsService.setDefaultBankAccount(user.id, accountId);
  }

  @Get('me/onboarding-status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get onboarding status and progress' })
  @ApiResponse({ status: 200, description: 'Onboarding status retrieved successfully' })
  async getOnboardingStatus(@CurrentUser() user: User) {
    return this.vendorsService.getOnboardingStatus(user.id);
  }

  @Get('me/dashboard')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get vendor dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Dashboard data retrieved successfully' })
  async getDashboard(@CurrentUser() user: User) {
    return this.vendorsService.getDashboard(user.id);
  }

  // Admin endpoints
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all vendors (Admin only)' })
  @ApiResponse({ status: 200, description: 'Vendors retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, enum: VendorStatus })
  @ApiQuery({ name: 'tier', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  async findAll(@Query() query: QueryVendorsDto) {
    return this.vendorsService.findAll(query);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get vendor by ID (Admin only)' })
  @ApiResponse({ status: 200, description: 'Vendor retrieved successfully', type: VendorResponseDto })
  async findById(@Param('id') id: string) {
    return this.vendorsService.findById(id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update vendor (Admin only)' })
  @ApiResponse({ status: 200, description: 'Vendor updated successfully', type: VendorResponseDto })
  async update(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() updateVendorDto: UpdateVendorDto,
  ) {
    return this.vendorsService.update(id, updateVendorDto, user.id);
  }

  @Put(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update vendor status (Admin only)' })
  @ApiResponse({ status: 200, description: 'Vendor status updated successfully' })
  async updateStatus(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() updateVendorStatusDto: UpdateVendorStatusDto,
  ) {
    return this.vendorsService.updateStatus(id, updateVendorStatusDto, user.id);
  }

  @Post(':id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve vendor (Admin only)' })
  @ApiResponse({ status: 200, description: 'Vendor approved successfully' })
  async approve(
    @CurrentUser() user: User,
    @Param('id') id: string,
  ) {
    return this.vendorsService.approveVendor(id, user.id);
  }

  @Post(':id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject vendor (Admin only)' })
  @ApiResponse({ status: 200, description: 'Vendor rejected successfully' })
  async reject(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body('reason') reason: string,
  ) {
    return this.vendorsService.rejectVendor(id, user.id, reason);
  }

  @Post(':id/suspend')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suspend vendor (Admin only)' })
  @ApiResponse({ status: 200, description: 'Vendor suspended successfully' })
  async suspend(
    @CurrentUser() user: User,
    @Param('id') id: string,
  ) {
    return this.vendorsService.updateStatus(
      id,
      { status: VendorStatus.SUSPENDED },
      user.id,
    );
  }

  @Post(':id/activate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate vendor (Admin only)' })
  @ApiResponse({ status: 200, description: 'Vendor activated successfully' })
  async activate(
    @CurrentUser() user: User,
    @Param('id') id: string,
  ) {
    return this.vendorsService.updateStatus(
      id,
      { status: VendorStatus.ACTIVE },
      user.id,
    );
  }

  @Post(':id/kyc/review')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Review vendor KYC (Admin only)' })
  @ApiResponse({ status: 200, description: 'KYC review completed' })
  async reviewKyc(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() reviewKycDto: ReviewKycDto,
  ) {
    return this.vendorsService.reviewKyc(id, reviewKycDto, user.id);
  }

  @Get(':id/documents')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get vendor documents (Admin only)' })
  @ApiResponse({ status: 200, description: 'Documents retrieved successfully' })
  async getVendorDocuments(@Param('id') id: string) {
    return this.vendorsService.getDocumentsByVendorId(id);
  }

  @Put(':vendorId/documents/:documentId/verify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify vendor document (Admin only)' })
  @ApiResponse({ status: 200, description: 'Document verified successfully' })
  async verifyDocument(
    @CurrentUser() user: User,
    @Param('vendorId') vendorId: string,
    @Param('documentId') documentId: string,
  ) {
    return this.vendorsService.verifyDocument(vendorId, documentId, user.id);
  }

  @Put(':vendorId/documents/:documentId/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reject vendor document (Admin only)' })
  @ApiResponse({ status: 200, description: 'Document rejected successfully' })
  async rejectDocument(
    @CurrentUser() user: User,
    @Param('vendorId') vendorId: string,
    @Param('documentId') documentId: string,
    @Body('reason') reason: string,
  ) {
    return this.vendorsService.rejectDocument(vendorId, documentId, user.id, reason);
  }
}
