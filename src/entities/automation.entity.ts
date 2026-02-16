import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Workspace } from './workspace.entity';
//events can trigger automations
export enum TriggerType {
  TASK_CREATED = 'TASK_CREATED',
  TASK_UPDATED = 'TASK_UPDATED',
  TASK_STATUS_CHANGED = 'TASK_STATUS_CHANGED',
  TASK_ASSIGNED = 'TASK_ASSIGNED',
  TASK_DUE_DATE_APPROACHING = 'TASK_DUE_DATE_APPROACHING',
  TASK_OVERDUE = 'TASK_OVERDUE',
  COMMENT_CREATED = 'COMMENT_CREATED',
}
//Rules that must be met for the automation to execute:
export interface AutomationCondition {
  field: string;
  operator: string;
  value: any;
}

export interface AutomationAction {
  type: string;
  params: Record<string, any>;
}

@Entity('automations')
export class Automation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'workspace_id' })
  workspaceId: string;

  @Column({
    type: 'enum',
    enum: TriggerType,
  })
  trigger_type: TriggerType;

  @Column({
    type: 'jsonb',
    default: [],
  })
  conditions: AutomationCondition[];

  @Column({
    type: 'jsonb',
    default: [],
  })
  actions: AutomationAction[];

  @Column({ name: 'is_active', default: true })
  is_active: boolean;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => Workspace, (workspace) => workspace.automations)
  @JoinColumn({ name: 'workspace_id' })
  workspace: Workspace;
}
