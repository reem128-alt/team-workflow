import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Board } from '../entities/board.entity';
import { Task, TaskStatus } from '../entities/task.entity';
import { CreateBoardDto } from './dto/create-board.dto';
import { UpdateBoardDto } from './dto/update-board.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { PaginatedResponse } from '../common/dto/pagination.dto';
import { PaginationService } from '../common/services/pagination.service';

@Injectable()
export class BoardsService {
  constructor(
    @InjectRepository(Board)
    private readonly boardRepository: Repository<Board>,
  ) {}

  async create(createBoardDto: CreateBoardDto): Promise<Board> {
    const board = this.boardRepository.create(createBoardDto);
    return await this.boardRepository.save(board);
  }

  async findAll(
    paginationDto?: PaginationDto,
  ): Promise<PaginatedResponse<Board>> {
    const query = this.boardRepository
      .createQueryBuilder('board')
      .leftJoinAndSelect('board.workspace', 'workspace')
      .leftJoinAndSelect('board.tasks', 'tasks');

    return PaginationService.paginate(query, paginationDto || {});
  }

  async findByWorkspace(
    workspaceId: string,
    paginationDto?: PaginationDto,
  ): Promise<PaginatedResponse<Board>> {
    const query = this.boardRepository
      .createQueryBuilder('board')
      .leftJoinAndSelect('board.tasks', 'tasks')
      .where('board.workspaceId = :workspaceId', { workspaceId });

    return PaginationService.paginate(query, paginationDto || {});
  }

  async findByWorkspaceWithDetails(
    workspaceId: string,
    paginationDto: PaginationDto,
  ): Promise<
    PaginatedResponse<
      Board & {
        taskCount: number;
        completedTasks: number;
        pendingTasks: number;
      }
    >
  > {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    // Get total count
    const total = await this.boardRepository.count({
      where: { workspaceId },
    });

    // Get paginated data with board info only
    const boards = await this.boardRepository.find({
      where: { workspaceId },
      skip,
      take: limit,
      order: { created_at: 'DESC' },
    });

    // Get task counts for each board
    const data = await Promise.all(
      boards.map(async (board) => {
        const taskCounts = await this.getTaskCountsForBoard(board.id);
        return {
          ...board,
          taskCount: taskCounts.total,
          completedTasks: taskCounts.completed,
          pendingTasks: taskCounts.pending,
        };
      }),
    );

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

  async findOne(id: string): Promise<Board> {
    const board = await this.boardRepository.findOne({
      where: { id },
      relations: ['workspace', 'tasks'],
    });

    if (!board) {
      throw new NotFoundException(`Board with ID ${id} not found`);
    }

    return board;
  }

  async update(id: string, updateBoardDto: UpdateBoardDto): Promise<Board> {
    const board = await this.findOne(id);

    Object.assign(board, updateBoardDto);
    return await this.boardRepository.save(board);
  }

  async remove(id: string): Promise<{ message: string }> {
    const board = await this.findOne(id);
    await this.boardRepository.softRemove(board);
    return { message: 'Board deleted successfully' };
  }

  private async getTaskCountsForBoard(boardId: string) {
    // Use the board repository's manager to get the Task repository
    const taskRepository = this.boardRepository.manager.getRepository(Task);

    const [total, completed, pending] = await Promise.all([
      taskRepository.count({ where: { boardId } }),
      taskRepository.count({ where: { boardId, status: TaskStatus.DONE } }),
      taskRepository.count({ where: { boardId, status: TaskStatus.TODO } }),
    ]);

    return {
      total,
      completed,
      pending,
    };
  }
}
