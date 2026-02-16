import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  OneToMany,
} from 'typeorm';
import { WorkspaceMember } from './workspace-member.entity';

export interface Permission {
  resource: string;
  actions: string[];
}

@Entity('roles')
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({
    type: 'jsonb',
    default: {},
  })
  permissions: Record<string, Permission>;

  @Column({ name: 'is_system', default: false })
  is_system: boolean;

  @CreateDateColumn()
  created_at: Date;

  @DeleteDateColumn()
  deleted_at: Date | null;

  @OneToMany(() => WorkspaceMember, (member) => member.role)
  members: WorkspaceMember[];
}
