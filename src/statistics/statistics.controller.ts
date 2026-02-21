import { Controller, Get, UseGuards, Req } from '@nestjs/common';
import { type Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/constants/permissions.constants';
import { User } from '../entities/user.entity';
import { StatisticsService } from './statistics.service';

interface RequestWithUser extends Request {
  user: User;
}

@ApiTags('Statistics')
@ApiBearerAuth()
@Controller('statistics')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Get('general')
  @ApiOperation({ summary: 'Get general system statistics (Super Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'General statistics retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Super Admin only' })
  @Permissions(PERMISSIONS.SYSTEM_READ)
  async getGeneralStatistics(@Req() req: RequestWithUser) {
    if (!req.user.isSuperAdmin) {
      throw new Error('Only super admins can access system statistics');
    }
    return this.statisticsService.getGeneralStatistics();
  }

  @Get('tasks')
  @ApiOperation({ summary: 'Get task statistics (Super Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Task statistics retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Super Admin only' })
  @Permissions(PERMISSIONS.SYSTEM_READ)
  async getTaskStatistics(@Req() req: RequestWithUser) {
    if (!req.user.isSuperAdmin) {
      throw new Error('Only super admins can access system statistics');
    }
    return this.statisticsService.getTaskStatistics();
  }

  @Get('invitations')
  @ApiOperation({ summary: 'Get invitation statistics (Super Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Invitation statistics retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Super Admin only' })
  @Permissions(PERMISSIONS.SYSTEM_READ)
  async getInvitationStatistics(@Req() req: RequestWithUser) {
    if (!req.user.isSuperAdmin) {
      throw new Error('Only super admins can access system statistics');
    }
    return this.statisticsService.getInvitationStatistics();
  }

  @Get('workspaces')
  @ApiOperation({ summary: 'Get workspace statistics (Super Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Workspace statistics retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Super Admin only' })
  @Permissions(PERMISSIONS.SYSTEM_READ)
  async getWorkspaceStatistics(@Req() req: RequestWithUser) {
    if (!req.user.isSuperAdmin) {
      throw new Error('Only super admins can access system statistics');
    }
    return this.statisticsService.getWorkspaceStatistics();
  }

  @Get()
  @ApiOperation({ summary: 'Get all statistics (Super Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'All statistics retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Super Admin only' })
  @Permissions(PERMISSIONS.SYSTEM_READ)
  async getAllStatistics(@Req() req: RequestWithUser) {
    if (!req.user.isSuperAdmin) {
      throw new Error('Only super admins can access system statistics');
    }

    const [general, tasks, invitations, workspaces] = await Promise.all([
      this.statisticsService.getGeneralStatistics(),
      this.statisticsService.getTaskStatistics(),
      this.statisticsService.getInvitationStatistics(),
      this.statisticsService.getWorkspaceStatistics(),
    ]);

    return {
      general,
      tasks,
      invitations,
      workspaces,
    };
  }
}
