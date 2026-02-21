import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Plan } from './plan.entity';
import { WorkspaceMember } from './workspace-member.entity';
import { Board } from './board.entity';
import { Task } from './task.entity';
import { Comment } from './comment.entity';
import { Automation } from './automation.entity';
import { ActivityLog } from './activity-log.entity';
import { Invitation } from './invitation.entity';

@Entity('workspaces')
export class Workspace {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ name: 'plan_id' })
  planId: string;

  @CreateDateColumn()
  created_at: Date;

  @DeleteDateColumn()
  deleted_at: Date;

  @ManyToOne(() => Plan, (plan) => plan.workspaces)
  @JoinColumn({ name: 'plan_id' })
  plan: Plan;

  @OneToMany(() => WorkspaceMember, (member) => member.workspace, {
    cascade: ['remove', 'soft-remove'],
  })
  members: WorkspaceMember[];

  @OneToMany(() => Board, (board) => board.workspace, {
    cascade: ['remove', 'soft-remove'],
  })
  boards: Board[];

  @OneToMany(() => Task, (task) => task.workspace, {
    cascade: ['remove', 'soft-remove'],
  })
  tasks: Task[];

  @OneToMany(() => Comment, (comment) => comment.workspace, {
    cascade: ['remove', 'soft-remove'],
  })
  comments: Comment[];

  @OneToMany(() => Automation, (automation) => automation.workspace, {
    cascade: ['remove', 'soft-remove'],
  })
  automations: Automation[];

  @OneToMany(() => ActivityLog, (log) => log.workspace, {
    cascade: ['remove', 'soft-remove'],
  })
  activityLogs: ActivityLog[];

  @OneToMany(() => Invitation, (invitation) => invitation.workspace, {
    cascade: ['remove', 'soft-remove'],
  })
  invitations: Invitation[];

  @Column({ nullable: true })
  invitationCount?: number;
}
