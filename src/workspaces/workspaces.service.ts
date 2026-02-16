import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Workspace } from '../entities/workspace.entity';
import { User } from '../entities/user.entity';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { Role } from '../entities/role.entity';
import { WorkspaceMember } from '../entities/workspace-member.entity';
import { MemberStatus } from '../entities/workspace-member.entity';

@Injectable()
export class WorkspacesService {
  constructor(
    @InjectRepository(Workspace)
    private readonly workspaceRepository: Repository<Workspace>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(WorkspaceMember)
    private readonly memberRepository: Repository<WorkspaceMember>,
  ) {}

  async create(
    createWorkspaceDto: CreateWorkspaceDto,
    user: User,
  ): Promise<Workspace> {
    // Create the workspace
    const workspace = this.workspaceRepository.create(createWorkspaceDto);
    const savedWorkspace = await this.workspaceRepository.save(workspace);

    // Find or create default "Owner" role with full permissions (global role)
    let ownerRole = await this.roleRepository.findOne({
      where: { name: 'Owner', is_system: true },
    });

    if (!ownerRole) {
      ownerRole = this.roleRepository.create({
        name: 'Owner',
        is_system: true,
        permissions: {
          workspace: {
            resource: 'workspace',
            actions: [
              'read',
              'write',
              'delete',
              'manage_members',
              'manage_roles',
            ],
          },
          board: {
            resource: 'board',
            actions: ['read', 'write', 'delete'],
          },
          task: {
            resource: 'task',
            actions: ['read', 'write', 'delete', 'assign'],
          },
        },
      });
      ownerRole = await this.roleRepository.save(ownerRole);
    }

    // Add the creator as a workspace member with Owner role
    const workspaceMember = this.memberRepository.create({
      userId: user.id,
      workspaceId: savedWorkspace.id,
      roleId: ownerRole.id,
      status: MemberStatus.ACTIVE,
    });
    await this.memberRepository.save(workspaceMember);

    return savedWorkspace;
  }

  async findAll(): Promise<Workspace[]> {
    return await this.workspaceRepository.find({
      relations: ['plan', 'members', 'boards'],
    });
  }

  async findOne(id: string): Promise<Workspace> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id },
      relations: ['plan', 'members', 'boards', 'tasks'],
    });

    if (!workspace) {
      throw new NotFoundException(`Workspace with ID ${id} not found`);
    }

    return workspace;
  }

  async update(
    id: string,
    updateWorkspaceDto: UpdateWorkspaceDto,
  ): Promise<Workspace> {
    const workspace = await this.findOne(id);

    Object.assign(workspace, updateWorkspaceDto);
    return await this.workspaceRepository.save(workspace);
  }

  async remove(id: string): Promise<{ message: string }> {
    const workspace = await this.findOne(id);

    // Cascade deletion will handle all related entities automatically
    await this.workspaceRepository.softRemove(workspace);

    return { message: 'Workspace and all related data deleted successfully' };
  }
}
