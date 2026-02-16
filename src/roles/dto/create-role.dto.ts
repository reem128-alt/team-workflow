import {
  IsString,
  IsNotEmpty,
  IsUUID,
  IsObject,
  IsBoolean,
  IsOptional,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Permission } from '../../entities/role.entity';

export class CreateRoleDto {
  @ApiPropertyOptional({
    description:
      'UUID of the workspace (optional - if not provided, creates a global role)',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsOptional()
  workspaceId?: string;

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
    description: 'Is this a system role',
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  is_system?: boolean;
}
