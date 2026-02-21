import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkspaceMember } from '../entities/workspace-member.entity';
import { CreateWorkspaceMemberDto } from './dto/create-workspace-member.dto';
import { UpdateWorkspaceMemberDto } from './dto/update-workspace-member.dto';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';
import { PaginationService } from '../common/services/pagination.service';

@Injectable()
export class WorkspaceMembersService {
  constructor(
    @InjectRepository(WorkspaceMember)
    private readonly memberRepository: Repository<WorkspaceMember>,
  ) {}

  async create(
    createMemberDto: CreateWorkspaceMemberDto,
  ): Promise<WorkspaceMember> {
    const member = this.memberRepository.create(createMemberDto);
    return await this.memberRepository.save(member);
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<WorkspaceMember>> {
    const query = this.memberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .leftJoinAndSelect('member.workspace', 'workspace')
      .leftJoinAndSelect('member.role', 'role');

    return PaginationService.paginate(query, paginationDto);
  }

  async findByWorkspace(
    workspaceId: string,
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<WorkspaceMember>> {
    const { page = 1, limit = 10, search } = paginationDto;
    const skip = (page - 1) * limit;

    // For search functionality, we need to use query builder
    if (search) {
      const query = this.memberRepository
        .createQueryBuilder('member')
        .leftJoinAndSelect('member.user', 'user')
        .leftJoinAndSelect('member.role', 'role')
        .where('member.workspaceId = :workspaceId', { workspaceId })
        .andWhere('(user.name ILIKE :search OR user.email ILIKE :search)', {
          search: `%${search}%`,
        })
        .orderBy('member.joined_at', 'DESC')
        .skip(skip)
        .take(limit);

      const [data, total] = await query.getManyAndCount();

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

    // Get total count (no search)
    const total = await this.memberRepository.count({
      where: { workspaceId },
    });

    // Get paginated data without search
    const data = await this.memberRepository.find({
      where: { workspaceId },
      relations: ['user', 'role'],
      skip,
      take: limit,
      order: { joined_at: 'DESC' },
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

  async findOne(id: string): Promise<WorkspaceMember> {
    const member = await this.memberRepository.findOne({
      where: { id },
      relations: ['user', 'workspace', 'role'],
    });

    if (!member) {
      throw new NotFoundException(`Workspace member with ID ${id} not found`);
    }

    return member;
  }

  async update(
    id: string,
    updateMemberDto: UpdateWorkspaceMemberDto,
  ): Promise<WorkspaceMember> {
    const member = await this.findOne(id);

    Object.assign(member, updateMemberDto);
    return await this.memberRepository.save(member);
  }

  async remove(id: string): Promise<{ message: string }> {
    const member = await this.findOne(id);
    await this.memberRepository.remove(member);
    return { message: 'Workspace member removed successfully' };
  }
}
