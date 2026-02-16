import { IsUUID, IsOptional, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { MemberStatus } from '../../entities/workspace-member.entity';

export class UpdateWorkspaceMemberDto {
  @ApiPropertyOptional({
    description: 'UUID of the role',
    example: '123e4567-e89b-12d3-a456-426614174002',
  })
  @IsUUID()
  @IsOptional()
  roleId?: string;

  @ApiPropertyOptional({
    enum: MemberStatus,
    description: 'Status of the member',
    example: MemberStatus.SUSPENDED,
  })
  @IsEnum(MemberStatus)
  @IsOptional()
  status?: MemberStatus;
}
