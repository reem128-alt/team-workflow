import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { Workspace } from './workspace.entity';

export interface PlanLimits {
  maxUsers: number;
  maxBoards: number;
  maxTasks: number;
  maxAutomations: number;
  maxStorage: number; // in MB
}

@Entity('plans')
export class Plan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({
    type: 'jsonb',
    default: {
      maxUsers: 5,
      maxBoards: 3,
      maxTasks: 100,
      maxAutomations: 5,
      maxStorage: 1000,
    },
  })
  limits: PlanLimits;

  @CreateDateColumn()
  created_at: Date;

  @OneToMany(() => Workspace, (workspace) => workspace.plan, { cascade: true })
  workspaces: Workspace[];
}
