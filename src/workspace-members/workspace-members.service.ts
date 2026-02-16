import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkspaceMember } from '../entities/workspace-member.entity';
import { CreateWorkspaceMemberDto } from './dto/create-workspace-member.dto';
import { UpdateWorkspaceMemberDto } from './dto/update-workspace-member.dto';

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

  async findAll(): Promise<WorkspaceMember[]> {
    return await this.memberRepository.find({
      relations: ['user', 'workspace', 'role'],
    });
  }

  async findByWorkspace(workspaceId: string): Promise<WorkspaceMember[]> {
    return await this.memberRepository.find({
      where: { workspaceId },
      relations: ['user', 'role'],
    });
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
