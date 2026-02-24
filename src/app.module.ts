import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { databaseConfig } from './config';
import { ContextInterceptor } from './common/interceptors/context.interceptor';
import { CommonModule } from './common/common.module';
import { ActivityLogSubscriber } from './subscribers/activity-log.subscriber';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { PlansModule } from './plans/plans.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { TasksModule } from './tasks/tasks.module';
import { CommentsModule } from './comments/comments.module';
import { BoardsModule } from './boards/boards.module';
import { RolesModule } from './roles/roles.module';
import { WorkspaceMembersModule } from './workspace-members/workspace-members.module';
import { AutomationsModule } from './automations/automations.module';
import { ActivityLogsModule } from './activity-logs/activity-logs.module';
import { InvitationsModule } from './invitations/invitations.module';
import { StatisticsModule } from './statistics/statistics.module';
import { NotificationsModule } from './notifications/notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig],
    }),
    EventEmitterModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService): TypeOrmModuleOptions => {
        const config = configService.get<TypeOrmModuleOptions>('database');
        if (!config) {
          throw new Error('Database configuration not found');
        }
        return config;
      },
      inject: [ConfigService],
    }),
    CommonModule,
    UsersModule,
    AuthModule,
    PlansModule,
    WorkspacesModule,
    BoardsModule,
    TasksModule,
    CommentsModule,
    RolesModule,
    WorkspaceMembersModule,
    AutomationsModule,
    ActivityLogsModule,
    InvitationsModule,
    StatisticsModule,
    NotificationsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    ActivityLogSubscriber,
    {
      provide: APP_INTERCEPTOR,
      useClass: ContextInterceptor,
    },
  ],
})
export class AppModule {}
