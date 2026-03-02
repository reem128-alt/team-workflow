import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Notification } from '../../entities/notification.entity';
import { User } from '../../entities/user.entity';
import { WorkspaceMember } from '../../entities/workspace-member.entity';
import { NotificationType } from '../enums/notification-type.enum';

export interface CreateNotificationDto {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data: Record<string, any>;
  workspaceId?: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(WorkspaceMember)
    private readonly workspaceMemberRepository: Repository<WorkspaceMember>,
  ) {}

  async create(
    notificationData: CreateNotificationDto,
  ): Promise<Notification | null> {
    // Resolve email to user ID if needed
    const userId = await this.resolveUserId(notificationData.userId);
    if (!userId) return null;

    const notification = this.notificationRepository.create({
      userId,
      type: notificationData.type,
      title: notificationData.title,
      message: notificationData.message,
      data: notificationData.data,
      workspaceId: notificationData.workspaceId,
      isRead: false,
    });

    return await this.notificationRepository.save(notification);
  }

  async findByUser(
    userId: string,
    page = 1,
    limit = 10,
    workspaceId?: string,
  ): Promise<{ notifications: Notification[]; total: number }> {
    const skip = (page - 1) * limit;

    // If specific workspaceId is provided, check if user is a member
    if (workspaceId) {
      const isMember = await this.workspaceMemberRepository.findOne({
        where: { userId, workspaceId },
      });
      if (!isMember) {
        return { notifications: [], total: 0 };
      }
    }

    // Build query for notifications
    const query = this.notificationRepository
      .createQueryBuilder('notification')
      .where('notification.userId = :userId', { userId });

    // If workspaceId is provided, filter by workspace
    if (workspaceId) {
      query.andWhere('notification.workspaceId = :workspaceId', {
        workspaceId,
      });
    }

    // Get total count
    const total = await query.getCount();
    // Get paginated notifications
    const notifications = await query
      .orderBy('notification.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getMany();

    return { notifications, total };
  }

  async markAsRead(id: string, userId: string): Promise<Notification> {
    const notification = await this.notificationRepository.findOne({
      where: { id, userId },
    });

    if (!notification) {
      throw new Error('Notification not found');
    }

    notification.isRead = true;
    notification.readAt = new Date();

    return await this.notificationRepository.save(notification);
  }

  async markAllAsRead(userId: string, workspaceId?: string): Promise<void> {
    // If specific workspaceId is provided, check if user is a member
    if (workspaceId) {
      const isMember = await this.workspaceMemberRepository.findOne({
        where: { userId, workspaceId },
      });
      if (!isMember) {
        return; // User not a member of this workspace
      }
    }

    // Build query for unread notifications
    let query = this.notificationRepository
      .createQueryBuilder('notification')
      .where('notification.userId = :userId', { userId })
      .andWhere('notification.isRead = :isRead', { isRead: false });

    if (workspaceId) {
      // Filter by specific workspace
      query = query.andWhere('notification.workspaceId = :workspaceId', {
        workspaceId,
      });
    } else {
      // Get user's workspace memberships for filtering
      const userWorkspaces = await this.workspaceMemberRepository.find({
        where: { userId },
        select: ['workspaceId'],
      });

      const workspaceIds = userWorkspaces.map((member) => member.workspaceId);

      // Include notifications from user's workspaces AND global notifications (workspaceId IS NULL)
      if (workspaceIds.length > 0) {
        query = query.andWhere(
          '(notification.workspaceId IN (:...workspaceIds) OR notification.workspaceId IS NULL)',
          { workspaceIds },
        );
      } else {
        // User has no workspace memberships, only show global notifications
        query = query.andWhere('notification.workspaceId IS NULL');
      }
    }

    // Get the notification IDs first, then update them
    const notifications = await query.select('notification.id').getMany();
    const notificationIds = notifications.map((n) => n.id);

    if (notificationIds.length > 0) {
      await this.notificationRepository.update(
        { id: In(notificationIds) },
        { isRead: true, readAt: new Date() },
      );
    }
  }

  async getUnreadCount(userId: string, workspaceId?: string): Promise<number> {
    // If specific workspaceId is provided, check if user is a member
    if (workspaceId) {
      const isMember = await this.workspaceMemberRepository.findOne({
        where: { userId, workspaceId },
      });
      if (!isMember) {
        return 0; // User not a member of this workspace
      }
    }

    // Build query for unread notifications
    let query = this.notificationRepository
      .createQueryBuilder('notification')
      .where('notification.userId = :userId', { userId })
      .andWhere('notification.isRead = :isRead', { isRead: false });

    if (workspaceId) {
      // Filter by specific workspace
      query = query.andWhere('notification.workspaceId = :workspaceId', {
        workspaceId,
      });
    } else {
      // Get user's workspace memberships for filtering
      const userWorkspaces = await this.workspaceMemberRepository.find({
        where: { userId },
        select: ['workspaceId'],
      });

      const workspaceIds = userWorkspaces.map((member) => member.workspaceId);

      // Include notifications from user's workspaces AND global notifications (workspaceId IS NULL)
      if (workspaceIds.length > 0) {
        query = query.andWhere(
          '(notification.workspaceId IN (:...workspaceIds) OR notification.workspaceId IS NULL)',
          { workspaceIds },
        );
      } else {
        // User has no workspace memberships, only show global notifications
        query = query.andWhere('notification.workspaceId IS NULL');
      }
    }

    return await query.getCount();
  }

  async delete(id: string, userId: string): Promise<void> {
    const notification = await this.notificationRepository.findOne({
      where: { id, userId },
    });

    if (!notification) {
      throw new Error('Notification not found');
    }

    await this.notificationRepository.remove(notification);
  }

  private async resolveUserId(emailOrId: string): Promise<string | null> {
    // Check if it's already a UUID
    if (emailOrId.match(/^[0-9a-f]{8}-/i)) {
      return emailOrId;
    }

    // Resolve email to user ID
    const user = await this.userRepository.findOne({
      where: { email: emailOrId },
    });

    return user?.id || null;
  }
}
