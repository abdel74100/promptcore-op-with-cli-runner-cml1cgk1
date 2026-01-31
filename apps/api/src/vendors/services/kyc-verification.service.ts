import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { VendorStatus } from '@prisma/client';

export enum KYCDocumentType {
  ID_CARD = 'ID_CARD',
  PASSPORT = 'PASSPORT',
  BUSINESS_LICENSE = 'BUSINESS_LICENSE',
  TAX_CERTIFICATE = 'TAX_CERTIFICATE',
  BANK_STATEMENT = 'BANK_STATEMENT',
  PROOF_OF_ADDRESS = 'PROOF_OF_ADDRESS',
}

export enum KYCDocumentStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export interface KYCCheckResult {
  isComplete: boolean;
  missingDocuments: KYCDocumentType[];
  requiredDocuments: KYCDocumentType[];
  submittedDocuments: {
    type: string;
    status: string;
    fileName: string;
    submittedAt: Date;
  }[];
  canActivate: boolean;
  message: string;
}

@Injectable()
export class KYCVerificationService {
  private readonly logger = new Logger(KYCVerificationService.name);

  private readonly REQUIRED_DOCUMENTS = [
    KYCDocumentType.ID_CARD,
    KYCDocumentType.BUSINESS_LICENSE,
    KYCDocumentType.PROOF_OF_ADDRESS,
  ];

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Check KYC status for a vendor
   */
  async checkKYCStatus(vendorId: string): Promise<KYCCheckResult> {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
      include: {
        documents: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!vendor) {
      throw new BadRequestException('Vendor not found');
    }

    const submittedDocuments = vendor.documents.map((doc) => ({
      type: doc.type,
      status: doc.status,
      fileName: doc.fileName,
      submittedAt: doc.createdAt,
    }));

    const submittedTypes = new Set(
      vendor.documents
        .filter((doc) => doc.status !== KYCDocumentStatus.REJECTED)
        .map((doc) => doc.type)
    );

    const missingDocuments = this.REQUIRED_DOCUMENTS.filter(
      (type) => !submittedTypes.has(type)
    );

    const allApproved = this.REQUIRED_DOCUMENTS.every((type) => {
      const doc = vendor.documents.find((d) => d.type === type);
      return doc && doc.status === KYCDocumentStatus.APPROVED;
    });

    const isComplete = missingDocuments.length === 0;
    const canActivate = allApproved && vendor.status === VendorStatus.PENDING_APPROVAL;

    let message = '';
    if (!isComplete) {
      message = `Missing required documents: ${missingDocuments.join(', ')}`;
    } else if (!allApproved) {
      message = 'All documents submitted. Awaiting approval.';
    } else if (canActivate) {
      message = 'KYC complete. Vendor can be activated.';
    } else {
      message = 'KYC verification complete.';
    }

    return {
      isComplete,
      missingDocuments,
      requiredDocuments: this.REQUIRED_DOCUMENTS,
      submittedDocuments,
      canActivate,
      message,
    };
  }

  /**
   * Verify a document
   */
  async verifyDocument(
    documentId: string,
    verifiedBy: string,
    approved: boolean,
    rejectionReason?: string
  ) {
    const document = await this.prisma.vendorDocument.findUnique({
      where: { id: documentId },
      include: { vendor: true },
    });

    if (!document) {
      throw new BadRequestException('Document not found');
    }

    const updatedDocument = await this.prisma.vendorDocument.update({
      where: { id: documentId },
      data: {
        status: approved ? KYCDocumentStatus.APPROVED : KYCDocumentStatus.REJECTED,
        verifiedBy,
        verifiedAt: new Date(),
        rejectionReason: approved ? null : rejectionReason,
      },
    });

    this.logger.log(
      `Document ${documentId} ${approved ? 'approved' : 'rejected'} by admin ${verifiedBy}`
    );

    const kycStatus = await this.checkKYCStatus(document.vendorId);

    if (kycStatus.canActivate) {
      await this.prisma.vendor.update({
        where: { id: document.vendorId },
        data: {
          documentsSubmitted: true,
          complianceChecked: true,
        },
      });
      this.logger.log(`Vendor ${document.vendorId} KYC complete and ready for activation`);
    }

    return {
      document: updatedDocument,
      kycStatus,
    };
  }

  /**
   * Auto-check KYC completeness when documents are uploaded
   */
  async autoCheckKYC(vendorId: string): Promise<void> {
    const kycStatus = await this.checkKYCStatus(vendorId);

    if (kycStatus.isComplete && !kycStatus.canActivate) {
      await this.prisma.vendor.update({
        where: { id: vendorId },
        data: {
          documentsSubmitted: true,
        },
      });

      this.logger.log(`Vendor ${vendorId} has submitted all required documents`);
    }
  }

  /**
   * Get vendor onboarding progress
   */
  async getOnboardingProgress(vendorId: string) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
      include: {
        documents: true,
        bankAccounts: true,
        user: {
          select: {
            email: true,
            emailVerified: true,
            phone: true,
            phoneVerified: true,
          },
        },
      },
    });

    if (!vendor) {
      throw new BadRequestException('Vendor not found');
    }

    const steps = [
      {
        step: 1,
        name: 'Basic Information',
        completed: !!(
          vendor.businessName &&
          vendor.contactEmail &&
          vendor.description
        ),
        required: true,
      },
      {
        step: 2,
        name: 'Email Verification',
        completed: vendor.user.emailVerified,
        required: true,
      },
      {
        step: 3,
        name: 'Business Documents',
        completed: vendor.documentsSubmitted,
        required: true,
      },
      {
        step: 4,
        name: 'Bank Account',
        completed: vendor.bankAccounts.length > 0,
        required: true,
      },
      {
        step: 5,
        name: 'KYC Verification',
        completed: vendor.complianceChecked,
        required: true,
      },
      {
        step: 6,
        name: 'Admin Approval',
        completed: vendor.status === VendorStatus.ACTIVE,
        required: true,
      },
    ];

    const completedSteps = steps.filter((s) => s.completed).length;
    const totalSteps = steps.length;
    const progress = Math.round((completedSteps / totalSteps) * 100);

    const currentStep = steps.find((s) => !s.completed) || steps[steps.length - 1];

    return {
      vendorId,
      businessName: vendor.businessName,
      status: vendor.status,
      progress,
      completedSteps,
      totalSteps,
      currentStep,
      steps,
      canSubmitForApproval: completedSteps >= 4, // At least up to bank account
      isFullyOnboarded: vendor.status === VendorStatus.ACTIVE,
    };
  }

  /**
   * Validate document for upload
   */
  validateDocument(fileName: string, mimeType: string, fileSize: number): void {
    const allowedMimeTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
    ];

    if (!allowedMimeTypes.includes(mimeType)) {
      throw new BadRequestException(
        'Invalid file type. Only PDF and image files are allowed.'
      );
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (fileSize > maxSize) {
      throw new BadRequestException('File size exceeds 10MB limit');
    }

    const extension = fileName.split('.').pop()?.toLowerCase();
    const allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'webp'];

    if (!extension || !allowedExtensions.includes(extension)) {
      throw new BadRequestException('Invalid file extension');
    }
  }

  /**
   * Get required documents list
   */
  getRequiredDocuments(): { type: KYCDocumentType; description: string }[] {
    return [
      {
        type: KYCDocumentType.ID_CARD,
        description: 'Valid government-issued ID card or passport',
      },
      {
        type: KYCDocumentType.BUSINESS_LICENSE,
        description: 'Business registration certificate or license',
      },
      {
        type: KYCDocumentType.PROOF_OF_ADDRESS,
        description: 'Utility bill or bank statement (less than 3 months old)',
      },
    ];
  }

  /**
   * Get optional documents list
   */
  getOptionalDocuments(): { type: KYCDocumentType; description: string }[] {
    return [
      {
        type: KYCDocumentType.TAX_CERTIFICATE,
        description: 'Tax registration certificate (VAT number)',
      },
      {
        type: KYCDocumentType.BANK_STATEMENT,
        description: 'Recent bank statement for verification',
      },
    ];
  }
}
