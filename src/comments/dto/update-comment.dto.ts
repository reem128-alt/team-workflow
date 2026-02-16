import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateCommentDto {
  @ApiPropertyOptional({
    description: 'Content of the comment',
    example: 'Updated comment content',
  })
  @IsString()
  @IsOptional()
  content?: string;
}
