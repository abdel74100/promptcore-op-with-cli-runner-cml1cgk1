import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import {
  CreateNotificationDto,
  UpdateNotificationDto,
  QueryNotificationsDto,
  NotificationResponseDto,
  NotificationStatsDto,
  MarkAllAsReadDto,
} from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { IdParamDto } from '../common/dto';

@ApiTags('notifications')
@Controller({ path: 'notifications', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a notification (admin only)' })
  @ApiResponse({
    status: 201,
    description: 'Notification created successfully',
    type: NotificationResponseDto,
  })
  async create(
    @Body() createNotificationDto: CreateNotificationDto
  ): Promise<NotificationResponseDto> {
    return this.notificationsService.create(createNotificationDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all notifications for current user' })
  @ApiResponse({
    status: 200,
    description: 'Notifications retrieved successfully',
  })
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: QueryNotificationsDto
  ) {
    return this.notificationsService.findAll(userId, query);
  }

  @Get('unread')
  @ApiOperation({ summary: 'Get unread notifications for current user' })
  @ApiResponse({
    status: 200,
    description: 'Unread notifications retrieved successfully',
  })
  async findUnread(@CurrentUser('id') userId: string) {
    return this.notificationsService.findUnread(userId);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get notification statistics for current user' })
  @ApiResponse({
    status: 200,
    description: 'Notification statistics retrieved successfully',
    type: NotificationStatsDto,
  })
  async getStats(
    @CurrentUser('id') userId: string
  ): Promise<NotificationStatsDto> {
    return this.notificationsService.getStats(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get notification by ID' })
  @ApiResponse({
    status: 200,
    description: 'Notification retrieved successfully',
    type: NotificationResponseDto,
  })
  async findOne(
    @Param() params: IdParamDto,
    @CurrentUser('id') userId: string
  ): Promise<NotificationResponseDto> {
    return this.notificationsService.findById(params.id, userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update notification (mark as read/unread)' })
  @ApiResponse({
    status: 200,
    description: 'Notification updated successfully',
    type: NotificationResponseDto,
  })
  async update(
    @Param() params: IdParamDto,
    @Body() updateNotificationDto: UpdateNotificationDto,
    @CurrentUser('id') userId: string
  ): Promise<NotificationResponseDto> {
    return this.notificationsService.update(
      params.id,
      userId,
      updateNotificationDto
    );
  }

  @Post(':id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark notification as read' })
  @ApiResponse({
    status: 200,
    description: 'Notification marked as read',
    type: NotificationResponseDto,
  })
  async markAsRead(
    @Param() params: IdParamDto,
    @CurrentUser('id') userId: string
  ): Promise<NotificationResponseDto> {
    return this.notificationsService.markAsRead(params.id, userId);
  }

  @Post(':id/unread')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark notification as unread' })
  @ApiResponse({
    status: 200,
    description: 'Notification marked as unread',
    type: NotificationResponseDto,
  })
  async markAsUnread(
    @Param() params: IdParamDto,
    @CurrentUser('id') userId: string
  ): Promise<NotificationResponseDto> {
    return this.notificationsService.markAsUnread(params.id, userId);
  }

  @Post('read-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiResponse({
    status: 200,
    description: 'All notifications marked as read',
  })
  async markAllAsRead(
    @CurrentUser('id') userId: string,
    @Body() dto: MarkAllAsReadDto
  ) {
    const count = await this.notificationsService.markAllAsRead(userId);
    return {
      success: true,
      message: `${count} notifications marked as read`,
      count,
    };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete notification' })
  @ApiResponse({
    status: 204,
    description: 'Notification deleted successfully',
  })
  async remove(
    @Param() params: IdParamDto,
    @CurrentUser('id') userId: string
  ): Promise<void> {
    await this.notificationsService.delete(params.id, userId);
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete all notifications' })
  @ApiResponse({
    status: 200,
    description: 'All notifications deleted successfully',
  })
  async removeAll(@CurrentUser('id') userId: string) {
    const count = await this.notificationsService.deleteAll(userId);
    return {
      success: true,
      message: `${count} notifications deleted`,
      count,
    };
  }

  @Delete('read/clear')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete all read notifications' })
  @ApiResponse({
    status: 200,
    description: 'All read notifications deleted successfully',
  })
  async removeRead(@CurrentUser('id') userId: string) {
    const count = await this.notificationsService.deleteRead(userId);
    return {
      success: true,
      message: `${count} read notifications deleted`,
      count,
    };
  }
}
