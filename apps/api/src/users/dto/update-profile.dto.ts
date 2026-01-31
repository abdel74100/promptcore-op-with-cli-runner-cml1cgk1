import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsBoolean, IsDateString, MaxLength, IsIn } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({
    description: 'User biography',
    example: 'I love shopping for authentic products',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Bio must not exceed 500 characters' })
  bio?: string;

  @ApiPropertyOptional({
    description: 'Date of birth in ISO format',
    example: '1990-01-15',
  })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional({
    description: 'Gender',
    example: 'male',
    enum: ['male', 'female', 'other', 'prefer_not_to_say'],
  })
  @IsOptional()
  @IsString()
  @IsIn(['male', 'female', 'other', 'prefer_not_to_say'])
  gender?: string;

  @ApiPropertyOptional({
    description: 'Preferred language',
    example: 'fr',
    default: 'en',
  })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  language?: string;

  @ApiPropertyOptional({
    description: 'Timezone',
    example: 'Europe/Paris',
    default: 'UTC',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  timezone?: string;

  @ApiPropertyOptional({
    description: 'Newsletter subscription preference',
    example: true,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  newsletter?: boolean;

  @ApiPropertyOptional({
    description: 'Notifications preference',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  notifications?: boolean;
}
