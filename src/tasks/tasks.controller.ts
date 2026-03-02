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
import { TasksService, TaskWithCleanComments } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ChangeStatusDto } from './dto/change-status.dto';
import { TaskFiltersDto } from './dto/task-filters.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { TaskStatus, TaskPriority } from '../entities/task.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Tasks')
@ApiBearerAuth()
@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new task' })
  @ApiResponse({ status: 201, description: 'Task created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@Body() createTaskDto: CreateTaskDto) {
    return this.tasksService.create(createTaskDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all tasks or filter by board/workspace with pagination',
  })
  @ApiQuery({
    name: 'boardId',
    required: false,
    description: 'Filter tasks by board ID',
  })
  @ApiQuery({
    name: 'workspaceId',
    required: false,
    description: 'Filter tasks by workspace ID',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Paginated list of tasks' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query() paginationDto: PaginationDto,
    @Query('boardId') boardId?: string,
    @Query('workspaceId') workspaceId?: string,
  ) {
    if (boardId) {
      return this.tasksService.findByBoard(boardId, paginationDto);
    }
    if (workspaceId) {
      return this.tasksService.findByWorkspace(workspaceId, paginationDto);
    }
    return this.tasksService.findAll(paginationDto);
  }

  @Get('board/:boardId')
  @ApiOperation({ summary: 'Get all tasks of a board with full details' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'priority', required: false, enum: TaskPriority })
  @ApiQuery({ name: 'status', required: false, enum: TaskStatus })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of tasks with full details',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findByBoardId(
    @Param('boardId') boardId: string,
    @Query() taskFiltersDto: TaskFiltersDto,
  ) {
    const { priority, status, ...paginationDto } = taskFiltersDto;
    return this.tasksService.findByBoardWithDetails(boardId, paginationDto, {
      priority,
      status,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get task by ID' })
  @ApiResponse({ status: 200, description: 'Task found' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findOne(@Param('id') id: string): Promise<TaskWithCleanComments> {
    return this.tasksService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update task' })
  @ApiResponse({ status: 200, description: 'Task updated successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  update(@Param('id') id: string, @Body() updateTaskDto: UpdateTaskDto) {
    return this.tasksService.update(id, updateTaskDto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Change task status' })
  @ApiResponse({ status: 200, description: 'Task status changed successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 400, description: 'Invalid status value' })
  changeStatus(
    @Param('id') id: string,
    @Body() changeStatusDto: ChangeStatusDto,
    @Req() req: Request,
  ) {
    const user = req.user as { id: string; name: string; email: string };
    return this.tasksService.changeStatus(id, changeStatusDto.status, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete task (soft delete)' })
  @ApiResponse({ status: 200, description: 'Task deleted successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  remove(@Param('id') id: string) {
    return this.tasksService.remove(id);
  }
}
