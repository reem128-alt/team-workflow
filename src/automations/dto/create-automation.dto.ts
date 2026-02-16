import {
  IsUUID,
  IsNotEmpty,
  IsEnum,
  IsArray,
  IsBoolean,
  IsOptional,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  AutomationCondition,
  AutomationAction,
} from '../../entities/automation.entity';
import { TriggerType } from '../../entities/automation.entity';

export class CreateAutomationDto {
  @ApiProperty({
    description: 'UUID of the workspace',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  workspaceId: string;

  @ApiProperty({
    enum: TriggerType,
    description: 'Type of trigger',
    example: TriggerType.TASK_STATUS_CHANGED,
  })
  @IsEnum(TriggerType)
  @IsNotEmpty()
  trigger_type: TriggerType;

  @ApiProperty({
    description: 'Array of conditions',
    example: [{ field: 'status', operator: 'equals', value: 'DONE' }],
  })
  @IsArray()
  conditions: AutomationCondition[];

  @ApiProperty({
    description: 'Array of actions to perform',
    example: [
      { type: 'send_notification', params: { message: 'Task completed!' } },
    ],
  })
  @IsArray()
  actions: AutomationAction[];

  @ApiPropertyOptional({
    description: 'Is the automation active',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
