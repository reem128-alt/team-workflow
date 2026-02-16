import { IsString, IsOptional, IsNumber, IsObject } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import type { PlanLimits } from '../../entities/plan.entity';

export class UpdatePlanDto {
  @ApiPropertyOptional({
    description: 'Name of the plan',
    example: 'Premium Plan',
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    description: 'Price of the plan',
    example: 19.99,
  })
  @IsNumber()
  @IsOptional()
  price?: number;

  @ApiPropertyOptional({
    description: 'Plan limits configuration',
    example: {
      maxUsers: 10,
      maxBoards: 10,
      maxTasks: 500,
      maxAutomations: 20,
      maxStorage: 5000,
    },
  })
  @IsObject()
  @IsOptional()
  limits?: PlanLimits;
}
