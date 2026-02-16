import {
  EventSubscriber,
  EntitySubscriberInterface,
  InsertEvent,
  UpdateEvent,
  RemoveEvent,
  DataSource,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  ActivityLog,
  EntityType,
  Action,
} from '../entities/activity-log.entity';
import { Task } from '../entities/task.entity';
import { Board } from '../entities/board.entity';
import { Comment } from '../entities/comment.entity';
import { Workspace } from '../entities/workspace.entity';
import { Role } from '../entities/role.entity';
import { Automation } from '../entities/automation.entity';
import { getRequestContext } from '../common/request-context';

@Injectable()
@EventSubscriber()
export class ActivityLogSubscriber implements EntitySubscriberInterface {
  constructor(@InjectDataSource() dataSource: DataSource) {
    dataSource.subscribers.push(this);
  }

  private getEntityType(entity: unknown): EntityType | null {
    if (entity instanceof Task) return EntityType.TASK;
    if (entity instanceof Board) return EntityType.BOARD;
    if (entity instanceof Comment) return EntityType.COMMENT;
    if (entity instanceof Workspace) return EntityType.WORKSPACE;
    if (entity instanceof Role) return EntityType.ROLE;
    if (entity instanceof Automation) return EntityType.AUTOMATION;
    return null;
  }

  private getWorkspaceId(entity: unknown): string | null {
    if (
      entity &&
      typeof entity === 'object' &&
      'workspaceId' in entity &&
      (entity as Record<string, any>).workspaceId
    ) {
      return (entity as Record<string, any>).workspaceId as string;
    }
    if (entity instanceof Workspace && entity.id) {
      return entity.id;
    }
    return null;
  }

  private async createLog(
    event: InsertEvent<any> | UpdateEvent<any> | RemoveEvent<any>,
    action: Action,
    metadata: Record<string, any> = {},
  ): Promise<void> {
    const entity = event.entity as Record<string, any> | undefined;
    if (!entity) return;

    const entityType = this.getEntityType(entity);
    if (!entityType) return;

    const workspaceId = this.getWorkspaceId(entity);
    if (!workspaceId) return;

    const context = getRequestContext();
    const userId = context?.userId;
    if (!userId) return;

    const logRepository = event.manager.getRepository(ActivityLog);

    try {
      const log = logRepository.create({
        workspaceId,
        entityType,
        entityId: entity.id as string,
        action,
        metadata,
        performed_by: userId,
      });

      await logRepository.save(log);
    } catch (error) {
      console.error('Failed to create activity log:', error);
    }
  }

  async afterInsert(event: InsertEvent<any>): Promise<void> {
    await this.createLog(event, Action.CREATE);
  }

  async afterUpdate(event: UpdateEvent<any>): Promise<void> {
    const entity = event.entity as Record<string, any>;
    if (!entity) return;

    const metadata: Record<string, any> = {};

    if (event.updatedColumns && event.updatedColumns.length > 0) {
      for (const column of event.updatedColumns) {
        const propertyName = column.propertyName;
        const oldValue: unknown = event.databaseEntity
          ? (event.databaseEntity as Record<string, unknown>)[propertyName]
          : undefined;
        const newValue: unknown = entity[propertyName];

        if (oldValue !== newValue) {
          metadata[propertyName] = {
            old: oldValue,
            new: newValue,
          };
        }
      }
    }

    let action = Action.UPDATE;
    if (entity instanceof Task) {
      if (metadata['status']) {
        action = Action.STATUS_CHANGE;
      } else if (metadata['priority']) {
        action = Action.PRIORITY_CHANGE;
      } else if (metadata['assigned_user_id']) {
        const assignedUserChange = metadata['assigned_user_id'] as {
          old: unknown;
          new: unknown;
        };
        action = assignedUserChange.new ? Action.ASSIGN : Action.UNASSIGN;
      }
    }

    await this.createLog(event, action, metadata);
  }

  async afterRemove(event: RemoveEvent<any>): Promise<void> {
    await this.createLog(event, Action.DELETE);
  }
}
