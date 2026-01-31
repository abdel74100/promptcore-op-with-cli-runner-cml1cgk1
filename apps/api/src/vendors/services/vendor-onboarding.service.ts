import {
  Injectable,
  BadRequestException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { VendorStatus } from '@prisma/client';
import { CreateVendorDto } from '../dto/create-vendor.dto';
import { KycVerificationService } from './kyc-verification.service';

export interface OnboardingStep {
  step: number;
  name: string;
  description: string;
  completed: boolean;
  required: boolean;
}

export interface OnboardingProgress {
  currentStep: number;
  totalSteps: number;
  completedSteps: number;
  percentComplete: number;
  steps: OnboardingStep[];
  canActivate: boolean;
}

@Injectable()
export class VendorOnboardingService {
  private readonly logger = new Logger(VendorOnboardingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly kycService: KycVerificationService,
  ) {}

  /**
   * Initialize vendor onboarding process
   */
  async initializeOnboarding(userId: string, createVendorDto: CreateVendorDto) {
    const existingVendor = await this.prisma.vendor.findUnique({
      where: { userId },
    });

    if (existingVendor) {
      throw new BadRequestException('User already has a vendor account');
    }

    const slug = await this.generateUniqueSlug(createVendorDto.businessName);

    const vendor = await this.prisma.vendor.create({
      data: {
        userId,
        businessName: createVendorDto.businessName,
        slug,
        description: createVendorDto.description,
        businessType: createVendorDto.businessType,
        contactEmail: createVendorDto.contactEmail,
        contactPhone: createVendorDto.contactPhone,
        website: createVendorDto.website,
        status: VendorStatus.PENDING_APPROVAL,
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

    await this.prisma.activityLog.create({
      data: {
        userId,
        action: 'VENDOR_ONBOARDING_STARTED',
        description: 'Vendor onboarding process initiated',
        metadata: { vendorId: vendor.id, businessName: vendor.businessName },
      },
    });

    this.logger.log(`Vendor onboarding initialized for user ${userId}: ${vendor.businessName}`);

    return vendor;
  }

  /**
   * Get onboarding progress for a vendor
   */
  async getOnboardingProgress(vendorId: string): Promise<OnboardingProgress> {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
      include: {
        documents: true,
        bankAccounts: true,
        products: { take: 1 },
      },
    });

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    const steps: OnboardingStep[] = [
      {
        step: 1,
        name: 'Business Information',
        description: 'Complete your business profile and contact details',
        completed: this.isBusinessInfoComplete(vendor),
        required: true,
      },
      {
        step: 2,
        name: 'KYC Documents',
        description: 'Upload required verification documents',
        completed: vendor.documentsSubmitted && vendor.documents.length > 0,
        required: true,
      },
      {
        step: 3,
        name: 'Bank Account',
        description: 'Add your bank account for payouts',
        completed: vendor.bankAccounts.length > 0,
        required: true,
      },
      {
        step: 4,
        name: 'Verification',
        description: 'Wait for admin to verify your documents',
        completed: vendor.isVerified,
        required: true,
      },
      {
        step: 5,
        name: 'First Product',
        description: 'Add your first product to the marketplace',
        completed: vendor.products.length > 0,
        required: false,
      },
    ];

    const completedSteps = steps.filter((s) => s.completed).length;
    const requiredSteps = steps.filter((s) => s.required);
    const requiredCompleted = requiredSteps.filter((s) => s.completed).length;
    const canActivate = requiredCompleted === requiredSteps.length && vendor.isVerified;

    const currentStepIndex = steps.findIndex((s) => !s.completed);
    const currentStep = currentStepIndex !== -1 ? currentStepIndex + 1 : steps.length;

    return {
      currentStep,
      totalSteps: steps.length,
      completedSteps,
      percentComplete: Math.round((completedSteps / steps.length) * 100),
      steps,
      canActivate,
    };
  }

  /**
   * Complete a specific onboarding step
   */
  async completeStep(vendorId: string, step: number) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
      include: {
        documents: true,
        bankAccounts: true,
      },
    });

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    const progress = await this.getOnboardingProgress(vendorId);
    const stepInfo = progress.steps.find((s) => s.step === step);

    if (!stepInfo) {
      throw new BadRequestException('Invalid step number');
    }

    if (stepInfo.completed) {
      throw new BadRequestException('Step already completed');
    }

    switch (step) {
      case 1:
        if (!this.isBusinessInfoComplete(vendor)) {
          throw new BadRequestException(
            'Business information is incomplete. Please fill all required fields.',
          );
        }
        break;

      case 2:
        if (vendor.documents.length === 0) {
          throw new BadRequestException('Please upload at least one verification document');
        }
        await this.prisma.vendor.update({
          where: { id: vendorId },
          data: { documentsSubmitted: true },
        });
        break;

      case 3:
        if (vendor.bankAccounts.length === 0) {
          throw new BadRequestException('Please add a bank account for payouts');
        }
        break;

      case 4:
        throw new BadRequestException('Verification step must be completed by admin');

      default:
        break;
    }

    await this.prisma.activityLog.create({
      data: {
        userId: vendor.userId,
        action: 'VENDOR_ONBOARDING_STEP_COMPLETED',
        description: `Completed onboarding step ${step}: ${stepInfo.name}`,
        metadata: { vendorId, step, stepName: stepInfo.name },
      },
    });

    this.logger.log(`Vendor ${vendorId} completed onboarding step ${step}`);

    return this.getOnboardingProgress(vendorId);
  }

  /**
   * Finalize onboarding and request activation
   */
  async requestActivation(vendorId: string) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
      include: {
        documents: true,
        bankAccounts: true,
      },
    });

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    const progress = await this.getOnboardingProgress(vendorId);

    if (!progress.canActivate) {
      const incompleteSteps = progress.steps
        .filter((s) => s.required && !s.completed)
        .map((s) => s.name);
      throw new BadRequestException(
        `Cannot request activation. Please complete required steps: ${incompleteSteps.join(', ')}`,
      );
    }

    if (vendor.status === VendorStatus.ACTIVE) {
      throw new BadRequestException('Vendor is already active');
    }

    if (vendor.status === VendorStatus.REJECTED) {
      throw new BadRequestException('Vendor application was rejected. Please contact support.');
    }

    await this.prisma.vendor.update({
      where: { id: vendorId },
      data: {
        status: VendorStatus.PENDING_APPROVAL,
        documentsSubmitted: true,
      },
    });

    await this.prisma.activityLog.create({
      data: {
        userId: vendor.userId,
        action: 'VENDOR_ACTIVATION_REQUESTED',
        description: 'Vendor requested account activation',
        metadata: { vendorId },
      },
    });

    this.logger.log(`Vendor ${vendorId} requested activation`);

    return {
      message: 'Activation requested successfully. Your application will be reviewed by our team.',
      status: VendorStatus.PENDING_APPROVAL,
    };
  }

  /**
   * Check if business information is complete
   */
  private isBusinessInfoComplete(vendor: any): boolean {
    return !!(
      vendor.businessName &&
      vendor.slug &&
      vendor.businessType &&
      vendor.contactEmail &&
      vendor.contactPhone &&
      vendor.description
    );
  }

  /**
   * Generate a unique slug from business name
   */
  private async generateUniqueSlug(businessName: string): Promise<string> {
    let slug = businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    let uniqueSlug = slug;
    let counter = 1;

    while (await this.slugExists(uniqueSlug)) {
      uniqueSlug = `${slug}-${counter}`;
      counter++;
    }

    return uniqueSlug;
  }

  /**
   * Check if slug already exists
   */
  private async slugExists(slug: string): Promise<boolean> {
    const vendor = await this.prisma.vendor.findUnique({
      where: { slug },
    });
    return !!vendor;
  }

  /**
   * Get onboarding statistics (admin use)
   */
  async getOnboardingStatistics() {
    const [
      total,
      pendingApproval,
      active,
      rejected,
      incomplete,
      withDocuments,
      verified,
    ] = await Promise.all([
      this.prisma.vendor.count(),
      this.prisma.vendor.count({ where: { status: VendorStatus.PENDING_APPROVAL } }),
      this.prisma.vendor.count({ where: { status: VendorStatus.ACTIVE } }),
      this.prisma.vendor.count({ where: { status: VendorStatus.REJECTED } }),
      this.prisma.vendor.count({
        where: {
          status: VendorStatus.PENDING_APPROVAL,
          documentsSubmitted: false,
        },
      }),
      this.prisma.vendor.count({ where: { documentsSubmitted: true } }),
      this.prisma.vendor.count({ where: { isVerified: true } }),
    ]);

    return {
      total,
      pendingApproval,
      active,
      rejected,
      incomplete,
      withDocuments,
      verified,
      conversionRate: total > 0 ? ((active / total) * 100).toFixed(2) : 0,
    };
  }
}
