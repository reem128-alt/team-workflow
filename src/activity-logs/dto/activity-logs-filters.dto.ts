import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class ActivityLogsFiltersDto extends PaginationDto {
  @ApiProperty({
    description: 'Filter logs by workspace ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  workspaceId?: string;
}
