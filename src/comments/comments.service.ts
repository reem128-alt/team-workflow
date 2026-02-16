import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from '../entities/comment.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { PaginatedResponse } from '../common/dto/pagination.dto';
import { PaginationService } from '../common/services/pagination.service';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
  ) {}

  async create(createCommentDto: CreateCommentDto): Promise<Comment> {
    const comment = this.commentRepository.create(createCommentDto);
    return await this.commentRepository.save(comment);
  }

  async findAll(
    paginationDto?: PaginationDto,
  ): Promise<PaginatedResponse<Comment>> {
    const query = this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.workspace', 'workspace')
      .leftJoinAndSelect('comment.task', 'task')
      .leftJoinAndSelect('comment.user', 'user')
      .orderBy('comment.created_at', 'DESC');

    return PaginationService.paginate(query, paginationDto || {});
  }

  async findByTask(
    taskId: string,
    paginationDto?: PaginationDto,
  ): Promise<PaginatedResponse<Comment>> {
    const query = this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.user', 'user')
      .where('comment.taskId = :taskId', { taskId })
      .orderBy('comment.created_at', 'DESC');

    return PaginationService.paginate(query, paginationDto || {});
  }

  async findOne(id: string): Promise<Comment> {
    const comment = await this.commentRepository.findOne({
      where: { id },
      relations: ['workspace', 'task', 'user'],
    });

    if (!comment) {
      throw new NotFoundException(`Comment with ID ${id} not found`);
    }

    return comment;
  }

  async update(
    id: string,
    updateCommentDto: UpdateCommentDto,
  ): Promise<Comment> {
    const comment = await this.findOne(id);

    Object.assign(comment, updateCommentDto);
    return await this.commentRepository.save(comment);
  }

  async remove(id: string): Promise<{ message: string }> {
    const comment = await this.findOne(id);
    await this.commentRepository.softRemove(comment);
    return { message: 'Comment deleted successfully' };
  }
}
