import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityLog } from '../entities/activity-log.entity';
import { CreateActivityLogDto } from './dto/create-activity-log.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { PaginatedResponse } from '../common/dto/pagination.dto';
import { PaginationService } from '../common/services/pagination.service';

@Injectable()
export class ActivityLogsService {
  constructor(
    @InjectRepository(ActivityLog)
    private readonly activityLogRepository: Repository<ActivityLog>,
  ) {}

  async create(
    createActivityLogDto: CreateActivityLogDto,
  ): Promise<ActivityLog> {
    const log = this.activityLogRepository.create(createActivityLogDto);
    return await this.activityLogRepository.save(log);
  }

  async findAll(
    paginationDto?: PaginationDto,
  ): Promise<PaginatedResponse<ActivityLog>> {
    const query = this.activityLogRepository
      .createQueryBuilder('activityLog')
      .leftJoinAndSelect('activityLog.workspace', 'workspace')
      .leftJoinAndSelect('activityLog.performer', 'performer')
      .orderBy('activityLog.created_at', 'DESC');

    return PaginationService.paginate(query, paginationDto || {});
  }

  async findByWorkspace(
    workspaceId: string,
    paginationDto?: PaginationDto,
  ): Promise<PaginatedResponse<ActivityLog>> {
    const query = this.activityLogRepository
      .createQueryBuilder('activityLog')
      .leftJoinAndSelect('activityLog.performer', 'performer')
      .where('activityLog.workspaceId = :workspaceId', { workspaceId })
      .orderBy('activityLog.created_at', 'DESC');

    return PaginationService.paginate(query, paginationDto || {});
  }

  async findOne(id: string): Promise<ActivityLog> {
    const log = await this.activityLogRepository.findOne({
      where: { id },
      relations: ['workspace', 'performer'],
    });

    if (!log) {
      throw new NotFoundException(`Activity log with ID ${id} not found`);
    }

    return log;
  }
}
