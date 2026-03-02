import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Task, TaskStatus, TaskPriority } from '../entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Workspace } from '../entities/workspace.entity';
import { Board } from '../entities/board.entity';
import { User } from '../entities/user.entity';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';
import { PaginationService } from '../common/services/pagination.service';

export interface TaskWithCleanComments {
  id: string;
  workspaceId: string;
  boardId: string;
  assigned_user_id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: Date;
  created_at: Date;
  deleted_at: Date;
  assignedUser?: {
    id: string;
    email: string;
    name: string;
    created_at: Date;
    isSuperAdmin: boolean;
  };
  comments: Array<{
    id: string;
    content: string;
    created_at: Date;
    user: {
      id: string;
      name: string;
      email: string;
    };
  }>;
}

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    @InjectRepository(Workspace)
    private readonly workspaceRepository: Repository<Workspace>,
    @InjectRepository(Board)
    private readonly boardRepository: Repository<Board>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(
    createTaskDto: CreateTaskDto,
    user?: { id: string; name: string; email: string },
  ): Promise<Task> {
    // Validate workspace exists
    const workspace = await this.workspaceRepository.findOne({
      where: { id: createTaskDto.workspaceId },
    });
    if (!workspace) {
      throw new BadRequestException(
        `Workspace with ID ${createTaskDto.workspaceId} not found`,
      );
    }

    // Validate board exists
    const board = await this.boardRepository.findOne({
      where: { id: createTaskDto.boardId },
    });
    if (!board) {
      throw new BadRequestException(
        `Board with ID ${createTaskDto.boardId} not found`,
      );
    }

    // Validate assigned user exists (if provided)
    if (createTaskDto.assigned_user_id) {
      const user = await this.userRepository.findOne({
        where: { id: createTaskDto.assigned_user_id },
      });
      if (!user) {
        throw new BadRequestException(
          `User with ID ${createTaskDto.assigned_user_id} not found`,
        );
      }
    }

    const task = this.taskRepository.create(createTaskDto);
    const savedTask = await this.taskRepository.save(task);

    // Emit task creation event for notifications
    if (user) {
      console.log('Emitting task.created event:', {
        taskId: savedTask.id,
        assigned_user_id: savedTask.assigned_user_id,
        createdBy: user.id,
      });
      this.eventEmitter.emit('task.created', {
        task: {
          id: savedTask.id,
          title: savedTask.title,
          workspaceId: savedTask.workspaceId,
          assigned_user_id: savedTask.assigned_user_id,
        },
        createdBy: user,
      });
    } else {
      console.log('No user provided for task creation notification');
    }

    return savedTask;
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Task>> {
    const query = this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.assignedUser', 'assignedUser')
      .leftJoinAndSelect('task.comments', 'comments');

    return PaginationService.paginate(query, paginationDto);
  }

  async findByBoard(
    boardId: string,
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Task>> {
    const query = this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.assignedUser', 'assignedUser')
      .leftJoinAndSelect('task.comments', 'comments')
      .where('task.boardId = :boardId', { boardId });

    return PaginationService.paginate(query, paginationDto);
  }

  async findByWorkspace(
    workspaceId: string,
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Task>> {
    const query = this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.assignedUser', 'assignedUser')
      .leftJoinAndSelect('task.comments', 'comments')
      .where('task.workspaceId = :workspaceId', { workspaceId });

    return PaginationService.paginate(query, paginationDto);
  }

  async findByBoardWithDetails(
    boardId: string,
    paginationDto: PaginationDto,
    filters?: { priority?: string; status?: string },
  ): Promise<PaginatedResponse<Task>> {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    // Build where condition
    const whereCondition: {
      boardId: string;
      priority?: TaskPriority;
      status?: TaskStatus;
    } = { boardId };

    if (filters?.priority) {
      const upperPriority = filters.priority.toUpperCase();
      if (Object.values(TaskPriority).includes(upperPriority as TaskPriority)) {
        whereCondition.priority = upperPriority as TaskPriority;
      }
    }

    if (filters?.status) {
      const upperStatus = filters.status.toUpperCase();
      if (Object.values(TaskStatus).includes(upperStatus as TaskStatus)) {
        whereCondition.status = upperStatus as TaskStatus;
      }
    }

    // Get total count
    const total = await this.taskRepository.count({
      where: whereCondition,
    });

    // Get paginated data with task details only
    const data = await this.taskRepository.find({
      where: whereCondition,
      relations: ['assignedUser', 'comments'],
      skip,
      take: limit,
      order: { created_at: 'DESC' },
    });

    // Calculate pagination meta
    const totalPages = Math.ceil(total / limit);
    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async findOne(id: string): Promise<TaskWithCleanComments> {
    const task = await this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.assignedUser', 'assignedUser')
      .leftJoinAndSelect('task.comments', 'comment')
      .leftJoinAndSelect('comment.user', 'user')
      .where('task.id = :id', { id })
      .getOne();

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    // Transform comments to include only user name, exclude workspaceId and taskId
    const transformedComments =
      task.comments?.map((comment) => ({
        id: comment.id,
        content: comment.content,
        created_at: comment.created_at,
        user: {
          id: comment.user.id,
          name: comment.user.name,
          email: comment.user.email,
        },
      })) || [];

    // Transform assignedUser to exclude sensitive fields
    const transformedAssignedUser = task.assignedUser
      ? {
          id: task.assignedUser.id,
          email: task.assignedUser.email,
          name: task.assignedUser.name,
          created_at: task.assignedUser.created_at,
          isSuperAdmin: task.assignedUser.isSuperAdmin,
        }
      : undefined;

    return {
      ...task,
      assignedUser: transformedAssignedUser,
      comments: transformedComments,
    };
  }

  async update(id: string, updateTaskDto: UpdateTaskDto): Promise<Task> {
    const task = await this.findOne(id);

    Object.assign(task, updateTaskDto);
    return await this.taskRepository.save(task);
  }

  async changeStatus(
    id: string,
    status: TaskStatus,
    user?: { id: string; name: string; email: string },
  ): Promise<Task> {
    const task = await this.taskRepository.findOne({ where: { id } });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    if (!Object.values(TaskStatus).includes(status)) {
      throw new BadRequestException('Invalid task status');
    }

    const oldStatus = task.status;
    task.status = status;
    const updatedTask = await this.taskRepository.save(task);

    // Emit status change event for notifications
    if (user && oldStatus !== status) {
      this.eventEmitter.emit('task.status_changed', {
        task: {
          id: task.id,
          title: task.title,
          workspaceId: task.workspaceId,
          assigned_user_id: task.assigned_user_id,
          assignedUser: task.assignedUser,
        },
        oldStatus,
        newStatus: status,
        changedBy: user,
      });
    }

    return updatedTask;
  }

  async remove(id: string): Promise<{ message: string }> {
    const task = await this.findOne(id);
    await this.taskRepository.softRemove(task);
    return { message: 'Task deleted successfully' };
  }
}
