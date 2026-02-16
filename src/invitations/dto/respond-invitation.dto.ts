import { IsEnum, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { InvitationStatus } from '../../entities/invitation.entity';

export class RespondInvitationDto {
  @ApiProperty({
    description: 'ID of the invitation to respond to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  invitationId: string;

  @ApiProperty({
    description: 'Response to the invitation',
    enum: InvitationStatus,
    example: InvitationStatus.ACCEPTED,
  })
  @IsEnum([InvitationStatus.ACCEPTED, InvitationStatus.DECLINED])
  status: InvitationStatus.ACCEPTED | InvitationStatus.DECLINED;
}
