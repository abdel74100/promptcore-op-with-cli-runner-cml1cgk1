import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Vendor, VendorStatus, VendorTier, UserRole, Prisma } from '@prisma/client';
import {
  CreateVendorDto,
  UpdateVendorDto,
  QueryVendorsDto,
  VendorOnboardingDto,
  UpdateVendorStatusDto,
  UploadDocumentDto,
  VerifyDocumentDto,
  CreateBankAccountDto,
  UpdateBankAccountDto,
} from './dto';

@Injectable()
export class VendorsService {
  private readonly logger = new Logger(VendorsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new vendor (onboarding step 1)
   */
  async create(userId: string, createVendorDto: CreateVendorDto) {
    // Check if user already has a vendor account
    const existingVendor = await this.prisma.vendor.findUnique({
      where: { userId },
    });

    if (existingVendor) {
      throw new ConflictException('User already has a vendor account');
    }

    // Check if slug is unique
    const slugExists = await this.prisma.vendor.findUnique({
      where: { slug: createVendorDto.slug },
    });

    if (slugExists) {
      throw new ConflictException('Slug is already taken');
    }

    // Create vendor with PENDING_APPROVAL status
    const vendor = await this.prisma.vendor.create({
      data: {
        userId,
        businessName: createVendorDto.businessName,
        slug: createVendorDto.slug,
        description: createVendorDto.description,
        businessType: createVendorDto.businessType,
        contactEmail: createVendorDto.contactEmail,
        contactPhone: createVendorDto.contactPhone,
        website: createVendorDto.website,
        status: VendorStatus.PENDING_APPROVAL,
        tier: VendorTier.BRONZE,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
    });

    // Update user role to VENDOR
    await this.prisma.user.update({
      where: { id: userId },
      data: { role: UserRole.VENDOR },
    });

    // Log activity
    await this.prisma.activityLog.create({
      data: {
        userId,
        action: 'VENDOR_APPLICATION_SUBMITTED',
        description: `Vendor application submitted for ${createVendorDto.businessName}`,
        metadata: { vendorId: vendor.id },
      },
    });

    this.logger.log(`Vendor created: ${vendor.businessName} (${vendor.id})`);
    return vendor;
  }

  /**
   * Complete vendor onboarding (submit all required information)
   */
  async completeOnboarding(vendorId: string, userId: string, onboardingDto: VendorOnboardingDto) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${vendorId} not found`);
    }

    if (vendor.userId !== userId) {
      throw new ForbiddenException('You do not have permission to update this vendor');
    }

    if (vendor.status !== VendorStatus.PENDING_APPROVAL) {
      throw new BadRequestException('Vendor is not in pending approval status');
    }

    // Update vendor with complete onboarding information
    const updatedVendor = await this.prisma.vendor.update({
      where: { id: vendorId },
      data: {
        description: onboardingDto.description,
        businessType: onboardingDto.businessType,
        registrationNumber: onboardingDto.registrationNumber,
        vatNumber: onboardingDto.vatNumber,
        website: onboardingDto.website,
        contactEmail: onboardingDto.contactEmail,
        contactPhone: onboardingDto.contactPhone,
        socialMedia: onboardingDto.socialMedia,
        logo: onboardingDto.logo,
        banner: onboardingDto.banner,
        documentsSubmitted: true,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        documents: true,
        bankAccounts: true,
      },
    });

    // Log activity
    await this.prisma.activityLog.create({
      data: {
        userId,
        action: 'VENDOR_ONBOARDING_COMPLETED',
        description: `Vendor onboarding completed for ${vendor.businessName}`,
        metadata: { vendorId },
      },
    });

    this.logger.log(`Vendor onboarding completed: ${vendorId}`);
    return updatedVendor;
  }

  /**
   * Find all vendors with pagination and filtering
   */
  async findAll(query: QueryVendorsDto) {
    const {
      page = 1,
      limit = 10,
      search,
      status,
      tier,
      isVerified,
      minRating,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.VendorWhereInput = {
      deletedAt: null,
    };

    if (search) {
      where.OR = [
        { businessName: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (tier) {
      where.tier = tier;
    }

    if (isVerified !== undefined) {
      where.isVerified = isVerified;
    }

    if (minRating !== undefined) {
      where.rating = { gte: minRating };
    }

    const [vendors, total] = await Promise.all([
      this.prisma.vendor.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
          _count: {
            select: {
              products: true,
              documents: true,
              bankAccounts: true,
            },
          },
        },
      }),
      this.prisma.vendor.count({ where }),
    ]);

    return {
      data: vendors,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Find vendor by ID
   */
  async findById(id: string, includeDetails = false) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id, deletedAt: null },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            avatar: true,
          },
        },
        documents: includeDetails,
        bankAccounts: includeDetails,
        _count: {
          select: {
            products: true,
            orders: true,
          },
        },
      },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${id} not found`);
    }

    return vendor;
  }

  /**
   * Find vendor by user ID
   */
  async findByUserId(userId: string) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { userId, deletedAt: null },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            avatar: true,
          },
        },
        documents: {
          orderBy: { createdAt: 'desc' },
        },
        bankAccounts: {
          orderBy: { isDefault: 'desc' },
        },
        _count: {
          select: {
            products: true,
            orders: true,
          },
        },
      },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor not found for user ${userId}`);
    }

    return vendor;
  }

  /**
   * Find vendor by slug (public profile)
   */
  async findBySlug(slug: string) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { slug, deletedAt: null },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        products: {
          where: {
            status: 'ACTIVE',
            deletedAt: null,
          },
          take: 10,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            name: true,
            slug: true,
            price: true,
            images: true,
            rating: true,
            totalReviews: true,
          },
        },
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with slug ${slug} not found`);
    }

    // Only show public vendors (active and verified)
    if (vendor.status !== VendorStatus.ACTIVE) {
      throw new NotFoundException(`Vendor not available`);
    }

    return vendor;
  }

  /**
   * Update vendor information
   */
  async update(id: string, userId: string, userRole: UserRole, updateVendorDto: UpdateVendorDto) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id, deletedAt: null },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${id} not found`);
    }

    // Check permissions
    const isOwner = vendor.userId === userId;
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.SUPER_ADMIN;

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException('You do not have permission to update this vendor');
    }

    // If slug is being changed, check uniqueness
    if (updateVendorDto.slug && updateVendorDto.slug !== vendor.slug) {
      const slugExists = await this.prisma.vendor.findUnique({
        where: { slug: updateVendorDto.slug },
      });

      if (slugExists) {
        throw new ConflictException('Slug is already taken');
      }
    }

    const updatedVendor = await this.prisma.vendor.update({
      where: { id },
      data: {
        businessName: updateVendorDto.businessName,
        slug: updateVendorDto.slug,
        description: updateVendorDto.description,
        logo: updateVendorDto.logo,
        banner: updateVendorDto.banner,
        businessType: updateVendorDto.businessType,
        registrationNumber: updateVendorDto.registrationNumber,
        vatNumber: updateVendorDto.vatNumber,
        website: updateVendorDto.website,
        contactEmail: updateVendorDto.contactEmail,
        contactPhone: updateVendorDto.contactPhone,
        socialMedia: updateVendorDto.socialMedia,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    // Log activity
    await this.prisma.activityLog.create({
      data: {
        userId,
        action: 'VENDOR_UPDATED',
        description: `Vendor updated: ${vendor.businessName}`,
        metadata: { vendorId: id },
      },
    });

    this.logger.log(`Vendor updated: ${id}`);
    return updatedVendor;
  }

  /**
   * Update vendor status (Admin only)
   */
  async updateStatus(
    id: string,
    adminId: string,
    updateStatusDto: UpdateVendorStatusDto,
  ) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id, deletedAt: null },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${id} not found`);
    }

    const { status, rejectionReason } = updateStatusDto;

    const updateData: Prisma.VendorUpdateInput = {
      status,
    };

    if (status === VendorStatus.ACTIVE) {
      updateData.approvedAt = new Date();
      updateData.approvedBy = adminId;
      updateData.isVerified = true;
      updateData.verifiedAt = new Date();
    }

    if (status === VendorStatus.REJECTED) {
      updateData.rejectionReason = rejectionReason;
    }

    const updatedVendor = await this.prisma.vendor.update({
      where: { id },
      data: updateData,
      include: {
        user: true,
      },
    });

    // Log activity
    await this.prisma.activityLog.create({
      data: {
        userId: vendor.userId,
        action: 'VENDOR_STATUS_UPDATED',
        description: `Vendor status updated to ${status}`,
        metadata: {
          vendorId: id,
          previousStatus: vendor.status,
          newStatus: status,
          updatedBy: adminId,
        },
      },
    });

    this.logger.log(`Vendor status updated: ${id} -> ${status}`);
    return updatedVendor;
  }

  /**
   * Approve vendor (Admin only)
   */
  async approve(id: string, adminId: string) {
    return this.updateStatus(id, adminId, {
      status: VendorStatus.ACTIVE,
    });
  }

  /**
   * Reject vendor (Admin only)
   */
  async reject(id: string, adminId: string, reason: string) {
    return this.updateStatus(id, adminId, {
      status: VendorStatus.REJECTED,
      rejectionReason: reason,
    });
  }

  /**
   * Suspend vendor (Admin only)
   */
  async suspend(id: string, adminId: string, reason: string) {
    const vendor = await this.updateStatus(id, adminId, {
      status: VendorStatus.SUSPENDED,
      rejectionReason: reason,
    });

    // Also update all active products to inactive
    await this.prisma.product.updateMany({
      where: {
        vendorId: id,
        status: 'ACTIVE',
      },
      data: {
        status: 'INACTIVE',
      },
    });

    return vendor;
  }

  /**
   * Upload vendor document (KYC)
   */
  async uploadDocument(vendorId: string, userId: string, uploadDocumentDto: UploadDocumentDto) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${vendorId} not found`);
    }

    if (vendor.userId !== userId) {
      throw new ForbiddenException('You do not have permission to upload documents for this vendor');
    }

    const document = await this.prisma.vendorDocument.create({
      data: {
        vendorId,
        type: uploadDocumentDto.type,
        fileName: uploadDocumentDto.fileName,
        fileUrl: uploadDocumentDto.fileUrl,
        fileSize: uploadDocumentDto.fileSize,
        mimeType: uploadDocumentDto.mimeType,
        status: 'pending',
      },
    });

    // Update vendor documentsSubmitted flag
    const documentTypes = await this.prisma.vendorDocument.groupBy({
      by: ['type'],
      where: {
        vendorId,
        status: { in: ['pending', 'approved'] },
      },
    });

    // Check if all required document types are submitted
    const requiredTypes = ['ID_CARD', 'BUSINESS_LICENSE', 'TAX_CERTIFICATE'];
    const hasAllDocuments = requiredTypes.every((type) =>
      documentTypes.some((doc) => doc.type === type)
    );

    if (hasAllDocuments) {
      await this.prisma.vendor.update({
        where: { id: vendorId },
        data: { documentsSubmitted: true },
      });
    }

    // Log activity
    await this.prisma.activityLog.create({
      data: {
        userId,
        action: 'VENDOR_DOCUMENT_UPLOADED',
        description: `Document uploaded: ${uploadDocumentDto.type}`,
        metadata: { vendorId, documentId: document.id },
      },
    });

    this.logger.log(`Document uploaded for vendor ${vendorId}: ${uploadDocumentDto.type}`);
    return document;
  }

  /**
   * Get vendor documents
   */
  async getDocuments(vendorId: string, userId: string, userRole: UserRole) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${vendorId} not found`);
    }

    // Check permissions
    const isOwner = vendor.userId === userId;
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.SUPER_ADMIN;

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException('You do not have permission to view these documents');
    }

    return this.prisma.vendorDocument.findMany({
      where: { vendorId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Verify vendor document (Admin only)
   */
  async verifyDocument(
    documentId: string,
    adminId: string,
    verifyDocumentDto: VerifyDocumentDto,
  ) {
    const document = await this.prisma.vendorDocument.findUnique({
      where: { id: documentId },
      include: { vendor: true },
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${documentId} not found`);
    }

    const { status, rejectionReason } = verifyDocumentDto;

    const updatedDocument = await this.prisma.vendorDocument.update({
      where: { id: documentId },
      data: {
        status,
        verifiedBy: adminId,
        verifiedAt: new Date(),
        rejectionReason: status === 'rejected' ? rejectionReason : null,
      },
    });

    // Check if all documents are verified
    const allDocuments = await this.prisma.vendorDocument.findMany({
      where: { vendorId: document.vendorId },
    });

    const allApproved = allDocuments.every((doc) => doc.status === 'approved');
    const anyRejected = allDocuments.some((doc) => doc.status === 'rejected');

    if (allApproved) {
      await this.prisma.vendor.update({
        where: { id: document.vendorId },
        data: {
          complianceChecked: true,
          isVerified: true,
          verifiedAt: new Date(),
        },
      });
    }

    // Log activity
    await this.prisma.activityLog.create({
      data: {
        userId: document.vendor.userId,
        action: 'VENDOR_DOCUMENT_VERIFIED',
        description: `Document ${status}: ${document.type}`,
        metadata: {
          vendorId: document.vendorId,
          documentId,
          status,
          verifiedBy: adminId,
        },
      },
    });

    this.logger.log(`Document verified: ${documentId} -> ${status}`);
    return updatedDocument;
  }

  /**
   * Delete vendor document
   */
  async deleteDocument(documentId: string, userId: string, userRole: UserRole) {
    const document = await this.prisma.vendorDocument.findUnique({
      where: { id: documentId },
      include: { vendor: true },
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${documentId} not found`);
    }

    // Check permissions
    const isOwner = document.vendor.userId === userId;
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.SUPER_ADMIN;

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException('You do not have permission to delete this document');
    }

    // Can only delete pending or rejected documents
    if (document.status === 'approved') {
      throw new BadRequestException('Cannot delete approved documents');
    }

    await this.prisma.vendorDocument.delete({
      where: { id: documentId },
    });

    this.logger.log(`Document deleted: ${documentId}`);
  }

  /**
   * Add bank account
   */
  async addBankAccount(
    vendorId: string,
    userId: string,
    createBankAccountDto: CreateBankAccountDto,
  ) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${vendorId} not found`);
    }

    if (vendor.userId !== userId) {
      throw new ForbiddenException('You do not have permission to add bank accounts for this vendor');
    }

    // If this is the first bank account or marked as default, set as default
    const existingAccounts = await this.prisma.vendorBankAccount.findMany({
      where: { vendorId },
    });

    const isDefault = existingAccounts.length === 0 || createBankAccountDto.isDefault;

    // If setting as default, unset other defaults
    if (isDefault) {
      await this.prisma.vendorBankAccount.updateMany({
        where: { vendorId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const bankAccount = await this.prisma.vendorBankAccount.create({
      data: {
        vendorId,
        accountHolder: createBankAccountDto.accountHolder,
        iban: createBankAccountDto.iban,
        bic: createBankAccountDto.bic,
        bankName: createBankAccountDto.bankName,
        isDefault,
      },
    });

    // Log activity
    await this.prisma.activityLog.create({
      data: {
        userId,
        action: 'VENDOR_BANK_ACCOUNT_ADDED',
        description: `Bank account added: ${bankAccount.bankName}`,
        metadata: { vendorId, bankAccountId: bankAccount.id },
      },
    });

    this.logger.log(`Bank account added for vendor ${vendorId}`);
    return bankAccount;
  }

  /**
   * Get vendor bank accounts
   */
  async getBankAccounts(vendorId: string, userId: string, userRole: UserRole) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${vendorId} not found`);
    }

    // Check permissions
    const isOwner = vendor.userId === userId;
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.SUPER_ADMIN;

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException('You do not have permission to view these bank accounts');
    }

    return this.prisma.vendorBankAccount.findMany({
      where: { vendorId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  /**
   * Update bank account
   */
  async updateBankAccount(
    bankAccountId: string,
    userId: string,
    updateBankAccountDto: UpdateBankAccountDto,
  ) {
    const bankAccount = await this.prisma.vendorBankAccount.findUnique({
      where: { id: bankAccountId },
      include: { vendor: true },
    });

    if (!bankAccount) {
      throw new NotFoundException(`Bank account with ID ${bankAccountId} not found`);
    }

    if (bankAccount.vendor.userId !== userId) {
      throw new ForbiddenException('You do not have permission to update this bank account');
    }

    // If setting as default, unset other defaults
    if (updateBankAccountDto.isDefault) {
      await this.prisma.vendorBankAccount.updateMany({
        where: {
          vendorId: bankAccount.vendorId,
          isDefault: true,
          id: { not: bankAccountId },
        },
        data: { isDefault: false },
      });
    }

    const updatedBankAccount = await this.prisma.vendorBankAccount.update({
      where: { id: bankAccountId },
      data: {
        accountHolder: updateBankAccountDto.accountHolder,
        iban: updateBankAccountDto.iban,
        bic: updateBankAccountDto.bic,
        bankName: updateBankAccountDto.bankName,
        isDefault: updateBankAccountDto.isDefault,
      },
    });

    this.logger.log(`Bank account updated: ${bankAccountId}`);
    return updatedBankAccount;
  }

  /**
   * Delete bank account
   */
  async deleteBankAccount(bankAccountId: string, userId: string) {
    const bankAccount = await this.prisma.vendorBankAccount.findUnique({
      where: { id: bankAccountId },
      include: { vendor: true },
    });

    if (!bankAccount) {
      throw new NotFoundException(`Bank account with ID ${bankAccountId} not found`);
    }

    if (bankAccount.vendor.userId !== userId) {
      throw new ForbiddenException('You do not have permission to delete this bank account');
    }

    // Cannot delete if it's the only bank account
    const accountCount = await this.prisma.vendorBankAccount.count({
      where: { vendorId: bankAccount.vendorId },
    });

    if (accountCount === 1) {
      throw new BadRequestException('Cannot delete the only bank account');
    }

    await this.prisma.vendorBankAccount.delete({
      where: { id: bankAccountId },
    });

    // If this was the default account, set another as default
    if (bankAccount.isDefault) {
      const nextAccount = await this.prisma.vendorBankAccount.findFirst({
        where: { vendorId: bankAccount.vendorId },
        orderBy: { createdAt: 'asc' },
      });

      if (nextAccount) {
        await this.prisma.vendorBankAccount.update({
          where: { id: nextAccount.id },
          data: { isDefault: true },
        });
      }
    }

    this.logger.log(`Bank account deleted: ${bankAccountId}`);
  }

  /**
   * Get vendor statistics
   */
  async getStatistics(vendorId: string, userId: string, userRole: UserRole) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${vendorId} not found`);
    }

    // Check permissions
    const isOwner = vendor.userId === userId;
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.SUPER_ADMIN;

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException('You do not have permission to view these statistics');
    }

    const [
      totalProducts,
      activeProducts,
      totalOrders,
      completedOrders,
      totalRevenue,
      pendingPayouts,
    ] = await Promise.all([
      this.prisma.product.count({
        where: { vendorId, deletedAt: null },
      }),
      this.prisma.product.count({
        where: { vendorId, status: 'ACTIVE', deletedAt: null },
      }),
      this.prisma.orderItem.count({
        where: { vendorId },
      }),
      this.prisma.orderItem.count({
        where: {
          vendorId,
          order: { status: 'DELIVERED' },
        },
      }),
      this.prisma.orderItem.aggregate({
        where: {
          vendorId,
          order: { status: { in: ['DELIVERED', 'COMPLETED'] } },
        },
        _sum: { price: true },
      }),
      this.prisma.payout.aggregate({
        where: {
          vendorId,
          status: 'PENDING',
        },
        _sum: { amount: true },
      }),
    ]);

    return {
      vendorId,
      products: {
        total: totalProducts,
        active: activeProducts,
      },
      orders: {
        total: totalOrders,
        completed: completedOrders,
      },
      revenue: {
        total: totalRevenue._sum.price || 0,
        pending: pendingPayouts._sum.amount || 0,
      },
      rating: vendor.rating,
      totalReviews: vendor.totalReviews,
    };
  }

  /**
   * Soft delete vendor
   */
  async softDelete(id: string, userId: string, userRole: UserRole) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id, deletedAt: null },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${id} not found`);
    }

    // Check permissions
    const isOwner = vendor.userId === userId;
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.SUPER_ADMIN;

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException('You do not have permission to delete this vendor');
    }

    await this.prisma.vendor.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: VendorStatus.INACTIVE,
      },
    });

    // Also deactivate all products
    await this.prisma.product.updateMany({
      where: { vendorId: id },
      data: { status: 'INACTIVE' },
    });

    // Log activity
    await this.prisma.activityLog.create({
      data: {
        userId,
        action: 'VENDOR_DELETED',
        description: `Vendor deleted: ${vendor.businessName}`,
        metadata: { vendorId: id },
      },
    });

    this.logger.log(`Vendor soft deleted: ${id}`);
  }
}
