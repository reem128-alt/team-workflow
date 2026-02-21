import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { StatisticsService } from './statistics.service';
import { StatisticsController } from './statistics.controller';
import { User } from '../entities/user.entity';
import { Workspace } from '../entities/workspace.entity';
import { Task } from '../entities/task.entity';
import { Invitation } from '../entities/invitation.entity';
import { Board } from '../entities/board.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Workspace, Task, Invitation, Board]),
    AuthModule,
  ],
  controllers: [StatisticsController],
  providers: [StatisticsService],
})
export class StatisticsModule {}
