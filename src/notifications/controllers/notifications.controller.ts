import {
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { NotificationsService } from '../services/notifications.service';
import { NotificationFiltersDto } from '../dto/notification-filters.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import express from 'express';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get user notifications' })
  @ApiResponse({
    status: 200,
    description: 'Notifications retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findAll(
    @Req() req: express.Request,
    @Query() filters: NotificationFiltersDto,
  ) {
    const userId = (req.user as Record<string, unknown>)['id'] as string;
    const { page = 1, limit = 10, workspaceId, ...filterOptions } = filters;
    const result = await this.notificationsService.findByUser(
      userId,
      page,
      limit,
      workspaceId,
    );

    // Apply additional filters if needed
    let notifications = result.notifications;
    if (filterOptions.type !== undefined) {
      notifications = notifications.filter(
        (n) => n.type === filterOptions.type,
      );
    }
    if (filterOptions.isRead !== undefined) {
      notifications = notifications.filter(
        (n) => n.isRead === filterOptions.isRead,
      );
    }

    return {
      data: notifications,
      meta: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
        hasNext: page < Math.ceil(result.total / limit),
        hasPrev: page > 1,
      },
    };
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notifications count' })
  @ApiResponse({
    status: 200,
    description: 'Unread count retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getUnreadCount(
    @Req() req: express.Request,
    @Query('workspaceId') workspaceId?: string,
  ) {
    const userId = (req.user as Record<string, unknown>)['id'] as string;
    const count = await this.notificationsService.getUnreadCount(
      userId,
      workspaceId,
    );
    return { count };
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  @ApiResponse({ status: 200, description: 'Notification marked as read' })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async markAsRead(@Param('id') id: string, @Req() req: express.Request) {
    const userId = (req.user as Record<string, unknown>)['id'] as string;
    return await this.notificationsService.markAsRead(id, userId);
  }

  @Patch('mark-all-read')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiResponse({ status: 200, description: 'All notifications marked as read' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async markAllAsRead(
    @Req() req: express.Request,
    @Query('workspaceId') workspaceId?: string,
  ) {
    const userId = (req.user as Record<string, unknown>)['id'] as string;
    await this.notificationsService.markAllAsRead(userId, workspaceId);
    return { message: 'All notifications marked as read' };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete notification' })
  @ApiResponse({
    status: 200,
    description: 'Notification deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async delete(@Param('id') id: string, @Req() req: express.Request) {
    const userId = (req.user as Record<string, unknown>)['id'] as string;
    await this.notificationsService.delete(id, userId);
    return { message: 'Notification deleted successfully' };
  }
}
