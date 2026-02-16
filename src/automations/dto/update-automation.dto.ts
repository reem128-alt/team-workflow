import { IsEnum, IsArray, IsBoolean, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import type {
  AutomationCondition,
  AutomationAction,
} from '../../entities/automation.entity';
import { TriggerType } from '../../entities/automation.entity';

export class UpdateAutomationDto {
  @ApiPropertyOptional({
    enum: TriggerType,
    description: 'Type of trigger',
    example: TriggerType.TASK_UPDATED,
  })
  @IsEnum(TriggerType)
  @IsOptional()
  trigger_type?: TriggerType;

  @ApiPropertyOptional({
    description: 'Array of conditions',
    example: [{ field: 'priority', operator: 'equals', value: 'HIGH' }],
  })
  @IsArray()
  @IsOptional()
  conditions?: AutomationCondition[];

  @ApiPropertyOptional({
    description: 'Array of actions to perform',
    example: [{ type: 'assign_user', params: { userId: 'user-id' } }],
  })
  @IsArray()
  @IsOptional()
  actions?: AutomationAction[];

  @ApiPropertyOptional({
    description: 'Is the automation active',
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
