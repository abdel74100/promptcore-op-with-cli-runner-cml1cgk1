import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEmail,
  IsOptional,
  IsEnum,
  IsUrl,
  ValidateNested,
  IsObject,
  IsBoolean,
  Length,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum OnboardingStep {
  BUSINESS_INFO = 'BUSINESS_INFO',
  CONTACT_INFO = 'CONTACT_INFO',
  BANK_DETAILS = 'BANK_DETAILS',
  DOCUMENTS = 'DOCUMENTS',
  REVIEW = 'REVIEW',
}

export class BusinessInfoDto {
  @ApiProperty({ description: 'Business name' })
  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  businessName: string;

  @ApiProperty({ description: 'Business slug (URL friendly)' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must be lowercase alphanumeric with hyphens only',
  })
  slug: string;

  @ApiPropertyOptional({ description: 'Business description' })
  @IsString()
  @IsOptional()
  @Length(10, 1000)
  description?: string;

  @ApiPropertyOptional({ description: 'Business type' })
  @IsString()
  @IsOptional()
  businessType?: string;

  @ApiPropertyOptional({ description: 'Business registration number' })
  @IsString()
  @IsOptional()
  registrationNumber?: string;

  @ApiPropertyOptional({ description: 'VAT number' })
  @IsString()
  @IsOptional()
  vatNumber?: string;

  @ApiPropertyOptional({ description: 'Website URL' })
  @IsUrl()
  @IsOptional()
  website?: string;
}

export class ContactInfoDto {
  @ApiProperty({ description: 'Contact email' })
  @IsEmail()
  @IsNotEmpty()
  contactEmail: string;

  @ApiPropertyOptional({ description: 'Contact phone' })
  @IsString()
  @IsOptional()
  contactPhone?: string;

  @ApiPropertyOptional({ description: 'Social media links' })
  @IsObject()
  @IsOptional()
  socialMedia?: {
    instagram?: string;
    facebook?: string;
    twitter?: string;
    linkedin?: string;
  };
}

export class SaveOnboardingStepDto {
  @ApiProperty({ enum: OnboardingStep, description: 'Onboarding step' })
  @IsEnum(OnboardingStep)
  step: OnboardingStep;

  @ApiProperty({ description: 'Step data' })
  @IsObject()
  data: any;
}

export class CompleteOnboardingDto {
  @ApiProperty({ description: 'Terms and conditions acceptance' })
  @IsBoolean()
  acceptTerms: boolean;

  @ApiProperty({ description: 'Privacy policy acceptance' })
  @IsBoolean()
  acceptPrivacy: boolean;
}

export class OnboardingStatusResponseDto {
  @ApiProperty({ description: 'Current onboarding step' })
  currentStep: OnboardingStep;

  @ApiProperty({ description: 'Completed steps' })
  completedSteps: OnboardingStep[];

  @ApiProperty({ description: 'Is onboarding complete' })
  isComplete: boolean;

  @ApiProperty({ description: 'Vendor ID if created' })
  vendorId?: string;

  @ApiProperty({ description: 'Progress percentage' })
  progress: number;

  @ApiProperty({ description: 'Onboarding data' })
  data: any;
}
