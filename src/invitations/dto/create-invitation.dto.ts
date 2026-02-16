import { IsEmail, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateInvitationDto {
  @ApiProperty({
    description: 'Email of the user to invite',
    example: 'user@example.com',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'ID of the workspace to invite to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  workspaceId: string;

  @ApiPropertyOptional({
    description: 'ID of the role to assign to the invited user',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsUUID()
  @IsOptional()
  roleId?: string;

  @ApiPropertyOptional({
    description: 'Personal message to include with the invitation',
    example: 'Please join our workspace to collaborate on the project',
  })
  @IsString()
  @IsOptional()
  message?: string;
}
