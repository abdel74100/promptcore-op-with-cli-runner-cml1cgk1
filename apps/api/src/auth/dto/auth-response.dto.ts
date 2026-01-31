import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsEmail, IsBoolean, IsEnum, IsDate, IsOptional } from 'class-validator';
import { UserRole, UserStatus } from '@prisma/client';
import { Type } from 'class-transformer';

export class UserDto {
  @ApiProperty({ 
    description: 'Unique user identifier',
    example: 'cuid1234567890' 
  })
  @IsString()
  id: string;

  @ApiProperty({ 
    description: 'User email address',
    example: 'user@example.com' 
  })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ 
    description: 'User first name',
    example: 'John' 
  })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({ 
    description: 'User last name',
    example: 'Doe' 
  })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({ 
    description: 'User phone number',
    example: '+1234567890' 
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ 
    description: 'User role',
    enum: UserRole,
    example: UserRole.CUSTOMER 
  })
  @IsEnum(UserRole)
  role: UserRole;

  @ApiProperty({ 
    description: 'User account status',
    enum: UserStatus,
    example: UserStatus.ACTIVE 
  })
  @IsEnum(UserStatus)
  status: UserStatus;

  @ApiProperty({ 
    description: 'Whether email is verified',
    example: false 
  })
  @IsBoolean()
  emailVerified: boolean;

  @ApiPropertyOptional({ 
    description: 'Email verification timestamp',
    example: '2024-01-30T20:00:00.000Z' 
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  emailVerifiedAt?: Date;

  @ApiPropertyOptional({ 
    description: 'Avatar image URL',
    example: 'https://example.com/avatar.jpg' 
  })
  @IsOptional()
  @IsString()
  avatar?: string;

  @ApiPropertyOptional({ 
    description: 'Last login timestamp',
    example: '2024-01-30T20:00:00.000Z' 
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  lastLoginAt?: Date;

  @ApiProperty({ 
    description: 'Account creation timestamp',
    example: '2024-01-30T20:00:00.000Z' 
  })
  @IsDate()
  @Type(() => Date)
  createdAt: Date;

  @ApiProperty({ 
    description: 'Account last update timestamp',
    example: '2024-01-30T20:00:00.000Z' 
  })
  @IsDate()
  @Type(() => Date)
  updatedAt: Date;
}

export class AuthResponseDto {
  @ApiProperty({ 
    description: 'User information',
    type: UserDto 
  })
  user: UserDto;

  @ApiProperty({
    description: 'JWT access token (expires in 15 minutes)',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  @IsString()
  accessToken: string;

  @ApiProperty({
    description: 'JWT refresh token (expires in 7 days)',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  @IsString()
  refreshToken: string;
}

export class TokenResponseDto {
  @ApiProperty({
    description: 'New JWT access token',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  @IsString()
  accessToken: string;

  @ApiProperty({
    description: 'New JWT refresh token',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  @IsString()
  refreshToken: string;
}

export class MessageResponseDto {
  @ApiProperty({
    description: 'Response message',
    example: 'Operation completed successfully',
  })
  @IsString()
  message: string;
}
