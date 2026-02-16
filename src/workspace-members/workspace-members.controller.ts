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
  @ApiOperation({ summary: 'Get all workspace members or filter by workspace' })
  @ApiQuery({
    name: 'workspaceId',
    required: false,
    description: 'Filter members by workspace ID',
  })
  @ApiResponse({ status: 200, description: 'List of workspace members' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(@Query('workspaceId') workspaceId?: string) {
    if (workspaceId) {
      return this.workspaceMembersService.findByWorkspace(workspaceId);
    }
    return this.workspaceMembersService.findAll();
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
