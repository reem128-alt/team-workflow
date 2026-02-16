import { IsString, IsNotEmpty, IsNumber, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import type { PlanLimits } from '../../entities/plan.entity';

export class CreatePlanDto {
  @ApiProperty({
    description: 'Name of the plan',
    example: 'Basic Plan',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Price of the plan',
    example: 9.99,
  })
  @IsNumber()
  @IsNotEmpty()
  price: number;

  @ApiProperty({
    description: 'Plan limits configuration',
    example: {
      maxUsers: 5,
      maxBoards: 3,
      maxTasks: 100,
      maxAutomations: 5,
      maxStorage: 1000,
    },
  })
  @IsObject()
  limits: PlanLimits;
}
