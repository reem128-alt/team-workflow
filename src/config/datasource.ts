import { DataSource } from 'typeorm';
import { User } from '../entities/user.entity';
import { Plan } from '../entities/plan.entity';
import { Workspace } from '../entities/workspace.entity';
import { WorkspaceMember } from '../entities/workspace-member.entity';
import { Role } from '../entities/role.entity';
import { Board } from '../entities/board.entity';
import { Task } from '../entities/task.entity';
import { Comment } from '../entities/comment.entity';
import { Automation } from '../entities/automation.entity';
import { ActivityLog } from '../entities/activity-log.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_DATABASE || 'teamflow',
  entities: [
    User,
    Plan,
    Workspace,
    WorkspaceMember,
    Role,
    Board,
    Task,
    Comment,
    Automation,
    ActivityLog,
  ],
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
  logging: true,
});
