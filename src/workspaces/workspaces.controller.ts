import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { type Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { WorkspacesService } from './workspaces.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/constants/permissions.constants';
import { User } from '../entities/user.entity';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';
import { Workspace } from '../entities/workspace.entity';

interface RequestWithUser extends Request {
  user: User;
}

@ApiTags('Workspaces')
@ApiBearerAuth()
@Controller('workspaces')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new workspace' })
  @ApiBody({
    type: CreateWorkspaceDto,
    examples: {
      example1: {
        summary: 'Basic workspace',
        value: {
          name: 'My Team Workspace',
          planId: '123e4567-e89b-12d3-a456-426614174000',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Workspace created successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Permissions(PERMISSIONS.WORKSPACE_WRITE)
  create(
    @Body() createWorkspaceDto: CreateWorkspaceDto,
    @Req() req: RequestWithUser,
  ) {
    return this.workspacesService.create(createWorkspaceDto, req.user);
  }

  @Get()
  @ApiOperation({ summary: 'Get all workspaces with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of workspaces',
    type: PaginatedResponse<Workspace>,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Permissions(PERMISSIONS.WORKSPACE_READ)
  findAll(
    @Query() paginationDto: PaginationDto,
    @Req() req: RequestWithUser,
  ): Promise<PaginatedResponse<Workspace>> {
    return this.workspacesService.findAll(paginationDto, req.user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get workspace by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workspace found',
  })
  @ApiResponse({ status: 404, description: 'Workspace not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Permissions(PERMISSIONS.WORKSPACE_READ)
  findOne(@Param('id') id: string) {
    return this.workspacesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update workspace' })
  @ApiBody({
    type: UpdateWorkspaceDto,
    examples: {
      example1: {
        summary: 'Update name',
        value: {
          name: 'Updated Workspace Name',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Workspace updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Workspace not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Permissions(PERMISSIONS.WORKSPACE_WRITE)
  update(
    @Param('id') id: string,
    @Body() updateWorkspaceDto: UpdateWorkspaceDto,
  ) {
    return this.workspacesService.update(id, updateWorkspaceDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete workspace (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Workspace deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'Workspace not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Permissions(PERMISSIONS.WORKSPACE_DELETE)
  remove(@Param('id') id: string) {
    return this.workspacesService.remove(id);
  }
}
