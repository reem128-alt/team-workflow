import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from '../entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Workspace } from '../entities/workspace.entity';
import { Board } from '../entities/board.entity';
import { User } from '../entities/user.entity';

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

  async findAll(): Promise<Task[]> {
    return await this.taskRepository.find({
      relations: ['workspace', 'board', 'assignedUser', 'comments'],
    });
  }

  async findByBoard(boardId: string): Promise<Task[]> {
    return await this.taskRepository.find({
      where: { boardId },
      relations: ['assignedUser', 'comments'],
    });
  }

  async findByWorkspace(workspaceId: string): Promise<Task[]> {
    return await this.taskRepository.find({
      where: { workspaceId },
      relations: ['board', 'assignedUser', 'comments'],
    });
  }

  async findOne(id: string): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id },
      relations: ['workspace', 'board', 'assignedUser', 'comments'],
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
