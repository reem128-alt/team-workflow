import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateBoardDto {
  @ApiPropertyOptional({
    description: 'Name of the board',
    example: 'Updated Board Name',
  })
  @IsString()
  @IsOptional()
  name?: string;
}
