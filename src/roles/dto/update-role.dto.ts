import { IsString, IsOptional, IsObject } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import type { Permission } from '../../entities/role.entity';

export class UpdateRoleDto {
  @ApiPropertyOptional({
    description: 'Name of the role',
    example: 'Senior Project Manager',
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    description: 'Permissions object',
    example: {
      tasks: {
        resource: 'tasks',
        actions: ['create', 'read', 'update', 'delete'],
      },
    },
  })
  @IsObject()
  @IsOptional()
  permissions?: Record<string, Permission>;
}
