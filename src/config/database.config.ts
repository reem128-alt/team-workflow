import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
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
import { Invitation } from '../entities/invitation.entity';
import { Notification } from '../entities/notification.entity';

export default registerAs(
  'database',
  (): TypeOrmModuleOptions => ({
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
      Invitation,
      Notification,
    ],
    synchronize: process.env.NODE_ENV === 'development', // TypeORM will automatically create tables.
    logging: process.env.NODE_ENV === 'development',
    migrations: ['dist/migrations/*.js'],
    migrationsRun: false,
  }),
);
