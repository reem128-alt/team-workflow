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
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { BoardsService } from './boards.service';
import { CreateBoardDto } from './dto/create-board.dto';
import { UpdateBoardDto } from './dto/update-board.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/constants/permissions.constants';
import { PaginationDto } from '../common/dto/pagination.dto';
import { PaginatedResponse } from '../common/dto/pagination.dto';
import type { Board } from '../entities/board.entity';

@ApiTags('Boards')
@ApiBearerAuth()
@Controller('boards')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class BoardsController {
  constructor(private readonly boardsService: BoardsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new board' })
  @ApiResponse({ status: 201, description: 'Board created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Permissions(PERMISSIONS.BOARD_WRITE)
  create(@Body() createBoardDto: CreateBoardDto, @Req() req: Request) {
    const user = req.user as { id: string; name: string; email: string };
    return this.boardsService.create(createBoardDto, user);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all boards or filter by workspace with pagination',
  })
  @ApiQuery({
    name: 'workspaceId',
    required: false,
    description: 'Filter boards by workspace ID',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Paginated list of boards' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('workspaceId') workspaceId?: string,
    @Query() paginationDto?: PaginationDto,
  ): Promise<PaginatedResponse<Board>> {
    if (workspaceId) {
      return this.boardsService.findByWorkspace(workspaceId, paginationDto);
    }
    return this.boardsService.findAll(paginationDto);
  }

  @Get('workspace/:workspaceId')
  @ApiOperation({
    summary: 'Get all boards of a workspace with task counts',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of boards with task counts',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findByWorkspaceId(
    @Param('workspaceId') workspaceId: string,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.boardsService.findByWorkspaceWithDetails(
      workspaceId,
      paginationDto,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get board by ID' })
  @ApiResponse({ status: 200, description: 'Board found' })
  @ApiResponse({ status: 404, description: 'Board not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findOne(@Param('id') id: string) {
    return this.boardsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update board' })
  @ApiResponse({ status: 200, description: 'Board updated successfully' })
  @ApiResponse({ status: 404, description: 'Board not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  update(
    @Param('id') id: string,
    @Body() updateBoardDto: UpdateBoardDto,
    @Req() req: Request,
  ) {
    const user = req.user as { id: string; name: string; email: string };
    return this.boardsService.update(id, updateBoardDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete board (soft delete)' })
  @ApiResponse({ status: 200, description: 'Board deleted successfully' })
  @ApiResponse({ status: 404, description: 'Board not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  remove(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as { id: string; name: string; email: string };
    return this.boardsService.remove(id, user);
  }
}
