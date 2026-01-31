import { IsString, IsNotEmpty, IsOptional, IsBoolean, MinLength, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBankAccountDto {
  @ApiProperty({ description: 'Account holder name' })
  @IsString()
  @IsNotEmpty()
  accountHolder: string;

  @ApiProperty({ description: 'IBAN number' })
  @IsString()
  @IsNotEmpty()
  @MinLength(15)
  @MaxLength(34)
  iban: string;

  @ApiPropertyOptional({ description: 'BIC/SWIFT code' })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(11)
  bic?: string;

  @ApiProperty({ description: 'Bank name' })
  @IsString()
  @IsNotEmpty()
  bankName: string;

  @ApiPropertyOptional({ description: 'Set as default bank account', default: false })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class UpdateBankAccountDto {
  @ApiPropertyOptional({ description: 'Account holder name' })
  @IsOptional()
  @IsString()
  accountHolder?: string;

  @ApiPropertyOptional({ description: 'Bank name' })
  @IsOptional()
  @IsString()
  bankName?: string;

  @ApiPropertyOptional({ description: 'Set as default bank account' })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
