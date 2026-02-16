import { IsUUID, IsNotEmpty, IsEnum, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { EntityType, Action } from '../../entities/activity-log.entity';

export class CreateActivityLogDto {
  @ApiProperty({
    description: 'UUID of the workspace',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  workspaceId: string;

  @ApiProperty({
    enum: EntityType,
    description: 'Type of entity',
    example: EntityType.TASK,
  })
  @IsEnum(EntityType)
  @IsNotEmpty()
  entityType: EntityType;

  @ApiProperty({
    description: 'UUID of the entity',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsUUID()
  @IsNotEmpty()
  entityId: string;

  @ApiProperty({
    enum: Action,
    description: 'Action performed',
    example: Action.UPDATE,
  })
  @IsEnum(Action)
  @IsNotEmpty()
  action: Action;

  @ApiProperty({
    description: 'Additional metadata',
    example: { field: 'status', oldValue: 'TODO', newValue: 'DONE' },
  })
  @IsObject()
  metadata: Record<string, any>;

  @ApiProperty({
    description: 'UUID of the user who performed the action',
    example: '123e4567-e89b-12d3-a456-426614174002',
  })
  @IsUUID()
  @IsNotEmpty()
  performed_by: string;
}
