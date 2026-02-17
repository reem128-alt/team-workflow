import {
  IsString,
  IsNotEmpty,
  IsObject,
  IsBoolean,
  IsOptional,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Permission } from '../../entities/role.entity';

export class CreateRoleDto {
  @ApiProperty({
    description: 'Name of the role',
    example: 'Project Manager',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Permissions object',
    example: {
      tasks: {
        resource: 'tasks',
        actions: ['create', 'read', 'update', 'delete'],
      },
      boards: { resource: 'boards', actions: ['create', 'read', 'update'] },
    },
  })
  @IsObject()
  permissions: Record<string, Permission>;

  @ApiPropertyOptional({
    description:
      'System roles are predefined roles that cannot be deleted or modified by users (e.g., Owner, Admin, Member)',
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  is_system?: boolean;
}
