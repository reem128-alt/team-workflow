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
} from '@nestjs/swagger';
import { ActivityLogsService } from './activity-logs.service';
import { CreateActivityLogDto } from './dto/create-activity-log.dto';
import { ActivityLogsFiltersDto } from './dto/activity-logs-filters.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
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
  @ApiResponse({ status: 200, description: 'Paginated list of activity logs' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query() filtersDto: ActivityLogsFiltersDto,
  ): Promise<PaginatedResponse<ActivityLog>> {
    if (filtersDto.workspaceId) {
      return this.activityLogsService.findByWorkspace(
        filtersDto.workspaceId,
        filtersDto,
      );
    }
    return this.activityLogsService.findAll(filtersDto);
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
