import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateNotificationDto {
  @ApiProperty({
    description: 'Mark notification as read',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isRead?: boolean;
}

export class MarkAllAsReadDto {
  @ApiProperty({
    description: 'Mark all notifications as read',
    example: true,
    default: true,
  })
  @IsBoolean()
  markAll: boolean = true;
}
