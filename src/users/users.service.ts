import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { PaginatedResponse } from '../common/dto/pagination.dto';
import { PaginationService } from '../common/services/pagination.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    // Hash password before saving
    if (createUserDto.password) {
      createUserDto.password = await bcrypt.hash(createUserDto.password, 10);
    }
    const user = this.usersRepository.create(createUserDto);
    return this.usersRepository.save(user);
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<UserResponseDto>> {
    const paginatedUsers = await PaginationService.paginate(
      this.usersRepository,
      paginationDto,
    );

    return {
      data: paginatedUsers.data.map((user) => this.toUserResponseDto(user)),
      meta: paginatedUsers.meta,
    };
  }

  async findOne(id: string): Promise<UserResponseDto> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return this.toUserResponseDto(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email },
      relations: [
        'workspaceMembers',
        'workspaceMembers.role',
        'workspaceMembers.workspace',
      ],
    });
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    Object.assign(user, updateUserDto);
    return this.usersRepository.save(user);
  }

  async remove(id: string): Promise<{ message: string }> {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: [
        'workspaceMembers',
        'assignedTasks',
        'comments',
        'activityLogs',
      ],
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    // Handle related records appropriately
    if (user.workspaceMembers) {
      // Remove workspace memberships
      await this.usersRepository.manager.remove(user.workspaceMembers);
    }

    if (user.assignedTasks) {
      // Reassign or remove tasks - here we'll remove them
      await this.usersRepository.manager.remove(user.assignedTasks);
    }

    if (user.comments) {
      // Remove comments made by this user
      await this.usersRepository.manager.remove(user.comments);
    }

    if (user.activityLogs) {
      // Remove activity logs for this user
      await this.usersRepository.manager.remove(user.activityLogs);
    }

    // Hard delete the user
    await this.usersRepository.remove(user);

    return { message: 'User and all related data permanently deleted' };
  }

  private toUserResponseDto(user: User): UserResponseDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      created_at: user.created_at,
    };
  }
}
