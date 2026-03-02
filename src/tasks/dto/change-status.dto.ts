import { IsEnum, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { TaskStatus } from '../../entities/task.entity';

export class ChangeStatusDto {
  @ApiProperty({
    enum: TaskStatus,
    description: 'New status for the task',
    example: TaskStatus.IN_PROGRESS,
  })
  @IsEnum(TaskStatus)
  @IsNotEmpty()
  status: TaskStatus;
}
