import { ApiProperty } from '@nestjs/swagger';
import { Plan } from '../../entities/plan.entity';
import { WorkspaceMember } from '../../entities/workspace-member.entity';
import { Board } from '../../entities/board.entity';

export class WorkspaceWithInvitationCount {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  planId: string;

  @ApiProperty()
  created_at: Date;

  @ApiProperty()
  deleted_at: Date;

  @ApiProperty()
  plan: Plan;

  @ApiProperty({ type: [WorkspaceMember] })
  members: WorkspaceMember[];

  @ApiProperty({ type: [Board] })
  boards: Board[];

  @ApiProperty({ description: 'Number of invitations for this workspace' })
  invitationCount: number;
}
