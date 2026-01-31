import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length, Matches } from 'class-validator';

export class VerifyEmailDto {
  @ApiProperty({
    description: 'Email verification token',
    example: 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6',
    minLength: 32,
    maxLength: 128,
  })
  @IsString({ message: 'Token must be a string' })
  @IsNotEmpty({ message: 'Verification token is required' })
  @Length(32, 128, { message: 'Token must be between 32 and 128 characters' })
  @Matches(/^[a-f0-9]+$/i, { message: 'Token must be a valid hexadecimal string' })
  token: string;
}
