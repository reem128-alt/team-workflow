import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from '../../entities/notification.entity';
import { User } from '../../entities/user.entity';
import { NotificationType } from '../enums/notification-type.enum';

export interface CreateNotificationDto {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data: Record<string, any>;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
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
      isRead: false,
    });

    return await this.notificationRepository.save(notification);
  }

  async findByUser(
    userId: string,
    page = 1,
    limit = 10,
  ): Promise<{ notifications: Notification[]; total: number }> {
    const skip = (page - 1) * limit;

    const [notifications, total] =
      await this.notificationRepository.findAndCount({
        where: { userId },
        order: { createdAt: 'DESC' as const },
        skip,
        take: limit,
      });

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

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationRepository.update(
      { userId, isRead: false },
      { isRead: true, readAt: new Date() },
    );
  }

  async getUnreadCount(userId: string): Promise<number> {
    return await this.notificationRepository.count({
      where: { userId, isRead: false },
    });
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
