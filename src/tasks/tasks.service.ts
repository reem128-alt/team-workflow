import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task, TaskStatus, TaskPriority } from '../entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Workspace } from '../entities/workspace.entity';
import { Board } from '../entities/board.entity';
import { User } from '../entities/user.entity';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';
import { PaginationService } from '../common/services/pagination.service';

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
  ) {}

  async create(createTaskDto: CreateTaskDto): Promise<Task> {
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
    return await this.taskRepository.save(task);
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

  async findOne(id: string): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id },
      relations: ['assignedUser', 'comments'],
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    return task;
  }

  async update(id: string, updateTaskDto: UpdateTaskDto): Promise<Task> {
    const task = await this.findOne(id);

    Object.assign(task, updateTaskDto);
    return await this.taskRepository.save(task);
  }

  async remove(id: string): Promise<{ message: string }> {
    const task = await this.findOne(id);
    await this.taskRepository.softRemove(task);
    return { message: 'Task deleted successfully' };
  }
}
