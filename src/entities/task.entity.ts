import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Workspace } from './workspace.entity';
import { Board } from './board.entity';
import { User } from './user.entity';
import { Comment } from './comment.entity';

export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  REVIEW = 'REVIEW',
  DONE = 'DONE',
}

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'workspace_id' })
  workspaceId: string;

  @Column({ name: 'board_id' })
  boardId: string;

  @Column({ name: 'assigned_user_id', nullable: true })
  assigned_user_id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: TaskStatus,
    default: TaskStatus.TODO,
  })
  status: TaskStatus;

  @Column({
    type: 'enum',
    enum: TaskPriority,
    default: TaskPriority.MEDIUM,
  })
  priority: TaskPriority;

  @Column({ name: 'due_date', type: 'timestamp', nullable: true })
  due_date: Date;

  @CreateDateColumn()
  created_at: Date;

  @DeleteDateColumn()
  deleted_at: Date;
  // Many tasks belong to one workspace
  @ManyToOne(() => Workspace, (workspace) => workspace.tasks)
  @JoinColumn({ name: 'workspace_id' })
  workspace: Workspace;

  // Many tasks belong to one board
  @ManyToOne(() => Board, (board) => board.tasks)
  @JoinColumn({ name: 'board_id' })
  board: Board;

  // Many tasks can be assigned to one user
  @ManyToOne(() => User, (user) => user.assignedTasks)
  @JoinColumn({ name: 'assigned_user_id' })
  assignedUser: User;

  // One task can have many comments
  @OneToMany(() => Comment, (comment) => comment.task)
  comments: Comment[];
}
