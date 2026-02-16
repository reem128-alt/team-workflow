import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { ActivityLogsService } from './activity-logs.service';
import { CreateActivityLogDto } from './dto/create-activity-log.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PaginationDto } from '../common/dto/pagination.dto';
import { PaginatedResponse } from '../common/dto/pagination.dto';
import { ActivityLog } from '../entities/activity-log.entity';

@ApiTags('Activity Logs')
@ApiBearerAuth()
@Controller('activity-logs')
@UseGuards(JwtAuthGuard)
export class ActivityLogsController {
  constructor(private readonly activityLogsService: ActivityLogsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new activity log' })
  @ApiResponse({
    status: 201,
    description: 'Activity log created successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@Body() createActivityLogDto: CreateActivityLogDto) {
    return this.activityLogsService.create(createActivityLogDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all activity logs or filter by workspace with pagination',
  })
  @ApiQuery({
    name: 'workspaceId',
    required: false,
    description: 'Filter logs by workspace ID',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Paginated list of activity logs' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('workspaceId') workspaceId?: string,
    @Query() paginationDto?: PaginationDto,
  ): Promise<PaginatedResponse<ActivityLog>> {
    if (workspaceId) {
      return this.activityLogsService.findByWorkspace(
        workspaceId,
        paginationDto,
      );
    }
    return this.activityLogsService.findAll(paginationDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get activity log by ID' })
  @ApiResponse({ status: 200, description: 'Activity log found' })
  @ApiResponse({ status: 404, description: 'Activity log not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findOne(@Param('id') id: string) {
    return this.activityLogsService.findOne(id);
  }
}
