import { Module } from '@nestjs/common';
import { VendorsController } from './vendors.controller';
import { VendorsService } from './vendors.service';
import { VendorOnboardingService } from './services/vendor-onboarding.service';
import { KycVerificationService } from './services/kyc-verification.service';
import { DocumentUploadService } from './services/document-upload.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [VendorsController],
  providers: [
    VendorsService,
    VendorOnboardingService,
    KycVerificationService,
    DocumentUploadService,
  ],
  exports: [VendorsService],
})
export class VendorsModule {}
