import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Workspace } from './workspace.entity';
import { User } from './user.entity';

export enum EntityType {
  USER = 'USER',
  WORKSPACE = 'WORKSPACE',
  BOARD = 'BOARD',
  TASK = 'TASK',
  COMMENT = 'COMMENT',
  AUTOMATION = 'AUTOMATION',
  ROLE = 'ROLE',
}

export enum Action {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  ASSIGN = 'ASSIGN',
  UNASSIGN = 'UNASSIGN',
  STATUS_CHANGE = 'STATUS_CHANGE',
  PRIORITY_CHANGE = 'PRIORITY_CHANGE',
}

@Entity('activity_logs')
export class ActivityLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'workspace_id' })
  workspaceId: string;

  @Column({
    type: 'enum',
    enum: EntityType,
    name: 'entity_type',
  })
  entityType: EntityType;

  @Column({ name: 'entity_id' })
  entityId: string;

  @Column({
    type: 'enum',
    enum: Action,
  })
  action: Action;

  @Column({
    type: 'jsonb',
    default: {},
  })
  metadata: Record<string, any>;

  @Column({ name: 'performed_by' })
  performed_by: string;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => Workspace, (workspace) => workspace.activityLogs)
  @JoinColumn({ name: 'workspace_id' }) // hold forign key`
  workspace: Workspace;

  @ManyToOne(() => User, (user) => user.activityLogs)
  @JoinColumn({ name: 'performed_by' }) // hold forign key
  performer: User;
}
