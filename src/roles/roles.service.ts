import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../entities/role.entity';
import { WorkspaceMember } from '../entities/workspace-member.entity';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { PaginatedResponse } from '../common/dto/pagination.dto';
import { PaginationService } from '../common/services/pagination.service';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(WorkspaceMember)
    private readonly memberRepository: Repository<WorkspaceMember>,
  ) {}

  async create(createRoleDto: CreateRoleDto): Promise<Role> {
    const role = this.roleRepository.create(createRoleDto);
    return await this.roleRepository.save(role);
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Role>> {
    const query = this.roleRepository
      .createQueryBuilder('role')
      .leftJoinAndSelect('role.members', 'members');

    return PaginationService.paginate(query, paginationDto);
  }

  async findGlobalRoles(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Role>> {
    const query = this.roleRepository
      .createQueryBuilder('role')
      .leftJoinAndSelect('role.members', 'members');

    return PaginationService.paginate(query, paginationDto);
  }

  async findAllAvailable(): Promise<Role[]> {
    return await this.roleRepository.find({
      relations: ['members'],
    });
  }

  async findOne(id: string): Promise<Role> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['members'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    return role;
  }

  async update(id: string, updateRoleDto: UpdateRoleDto): Promise<Role> {
    const role = await this.findOne(id);

    Object.assign(role, updateRoleDto);
    return await this.roleRepository.save(role);
  }

  async createDefaultGlobalRoles(): Promise<void> {
    // Check if default roles already exist
    const existingOwner = await this.roleRepository.findOne({
      where: { name: 'Owner', is_system: true },
    });

    if (!existingOwner) {
      const ownerRole = this.roleRepository.create({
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
      await this.roleRepository.save(ownerRole);
    }

    const existingAdmin = await this.roleRepository.findOne({
      where: { name: 'Admin', is_system: true },
    });

    if (!existingAdmin) {
      const adminRole = this.roleRepository.create({
        name: 'Admin',
        is_system: true,
        permissions: {
          workspace: {
            resource: 'workspace',
            actions: ['read', 'write', 'manage_members'],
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
      await this.roleRepository.save(adminRole);
    }

    const existingMember = await this.roleRepository.findOne({
      where: { name: 'Member', is_system: true },
    });

    if (!existingMember) {
      const memberRole = this.roleRepository.create({
        name: 'Member',
        is_system: true,
        permissions: {
          workspace: {
            resource: 'workspace',
            actions: ['read'],
          },
          board: {
            resource: 'board',
            actions: ['read', 'write'],
          },
          task: {
            resource: 'task',
            actions: ['read', 'write', 'assign'],
          },
        },
      });
      await this.roleRepository.save(memberRole);
    }
  }

  async reassignAndRemoveRole(
    roleId: string,
    newRoleId: string,
  ): Promise<{ message: string }> {
    const role = await this.findOne(roleId);
    const newRole = await this.findOne(newRoleId);

    // Prevent deletion of system roles
    if (role.is_system) {
      throw new Error(
        'Cannot delete system roles. These are predefined roles required for the system to function.',
      );
    }

    // Reassign all members to the new role
    await this.memberRepository
      .createQueryBuilder()
      .update(WorkspaceMember)
      .set({ roleId: newRoleId })
      .where('roleId = :roleId', { roleId })
      .andWhere('deleted_at IS NULL')
      .execute();

    // Soft delete the old role
    await this.roleRepository.softRemove(role);

    return {
      message: `Role "${role.name}" has been deleted and all affected members have been reassigned to "${newRole.name}".`,
    };
  }

  async remove(id: string): Promise<{ message: string }> {
    const role = await this.findOne(id);

    // Check if role is being used by any workspace members
    const memberCount = await this.roleRepository
      .createQueryBuilder('role')
      .leftJoin('role.members', 'member')
      .where('role.id = :id', { id })
      .andWhere('member.deleted_at IS NULL')
      .getCount();

    if (memberCount > 0) {
      throw new ConflictException(
        `Cannot delete role. It is currently assigned to ${memberCount} workspace member(s). Please reassign or remove these members first.`,
      );
    }

    // For system roles, prevent deletion
    if (role.is_system) {
      throw new BadRequestException(
        'Cannot delete system roles. These are predefined roles required for the system to function.',
      );
    }

    await this.roleRepository.softRemove(role);
    return { message: 'Role deleted successfully' };
  }
}
