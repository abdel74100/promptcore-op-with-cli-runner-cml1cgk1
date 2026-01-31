import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole, UserStatus, AuthProvider } from '@prisma/client';

export class UserResponseDto {
  @ApiProperty({
    description: 'User ID',
    example: 'cuid_123456',
  })
  id: string;

  @ApiProperty({
    description: 'User email',
    example: 'user@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'Email verified status',
    example: true,
  })
  emailVerified: boolean;

  @ApiPropertyOptional({
    description: 'Email verification date',
    example: '2024-01-01T00:00:00.000Z',
  })
  emailVerifiedAt: Date | null;

  @ApiProperty({
    description: 'User first name',
    example: 'John',
  })
  firstName: string;

  @ApiProperty({
    description: 'User last name',
    example: 'Doe',
  })
  lastName: string;

  @ApiPropertyOptional({
    description: 'User phone number',
    example: '+1234567890',
  })
  phone: string | null;

  @ApiProperty({
    description: 'Phone verified status',
    example: false,
  })
  phoneVerified: boolean;

  @ApiPropertyOptional({
    description: 'User avatar URL',
    example: 'https://example.com/avatar.jpg',
  })
  avatar: string | null;

  @ApiProperty({
    description: 'User role',
    enum: UserRole,
    example: UserRole.CUSTOMER,
  })
  role: UserRole;

  @ApiProperty({
    description: 'User status',
    enum: UserStatus,
    example: UserStatus.ACTIVE,
  })
  status: UserStatus;

  @ApiProperty({
    description: 'Authentication provider',
    enum: AuthProvider,
    example: AuthProvider.LOCAL,
  })
  authProvider: AuthProvider;

  @ApiProperty({
    description: 'User locale',
    example: 'fr',
  })
  locale: string;

  @ApiProperty({
    description: 'User timezone',
    example: 'Europe/Paris',
  })
  timezone: string;

  @ApiPropertyOptional({
    description: 'Last login date',
    example: '2024-01-01T00:00:00.000Z',
  })
  lastLoginAt: Date | null;

  @ApiProperty({
    description: 'User creation date',
    example: '2024-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'User last update date',
    example: '2024-01-01T00:00:00.000Z',
  })
  updatedAt: Date;
}
