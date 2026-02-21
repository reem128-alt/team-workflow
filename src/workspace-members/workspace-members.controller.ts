import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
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
import { WorkspaceMembersService } from './workspace-members.service';
import { CreateWorkspaceMemberDto } from './dto/create-workspace-member.dto';
import { UpdateWorkspaceMemberDto } from './dto/update-workspace-member.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PaginationDto } from '../common/dto/pagination.dto';

@ApiTags('Workspace Members')
@ApiBearerAuth()
@Controller('workspace-members')
@UseGuards(JwtAuthGuard)
export class WorkspaceMembersController {
  constructor(
    private readonly workspaceMembersService: WorkspaceMembersService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Add a member to workspace' })
  @ApiResponse({ status: 201, description: 'Member added successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@Body() createMemberDto: CreateWorkspaceMemberDto) {
    return this.workspaceMembersService.create(createMemberDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all workspace members or filter by workspace with pagination',
  })
  @ApiQuery({
    name: 'workspaceId',
    required: false,
    description: 'Filter members by workspace ID',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of workspace members',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query() paginationDto: PaginationDto,
    @Query('workspaceId') workspaceId?: string,
  ) {
    if (workspaceId) {
      return this.workspaceMembersService.findByWorkspace(
        workspaceId,
        paginationDto,
      );
    }
    return this.workspaceMembersService.findAll(paginationDto);
  }

  @Get('workspace/:workspaceId')
  @ApiOperation({
    summary: 'Get all members of a workspace with user and role details',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of workspace members with details',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findByWorkspaceId(
    @Param('workspaceId') workspaceId: string,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.workspaceMembersService.findByWorkspace(
      workspaceId,
      paginationDto,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get workspace member by ID' })
  @ApiResponse({ status: 200, description: 'Workspace member found' })
  @ApiResponse({ status: 404, description: 'Workspace member not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findOne(@Param('id') id: string) {
    return this.workspaceMembersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update workspace member' })
  @ApiResponse({
    status: 200,
    description: 'Workspace member updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Workspace member not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  update(
    @Param('id') id: string,
    @Body() updateMemberDto: UpdateWorkspaceMemberDto,
  ) {
    return this.workspaceMembersService.update(id, updateMemberDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove member from workspace' })
  @ApiResponse({
    status: 200,
    description: 'Workspace member removed successfully',
  })
  @ApiResponse({ status: 404, description: 'Workspace member not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  remove(@Param('id') id: string) {
    return this.workspaceMembersService.remove(id);
  }
}
