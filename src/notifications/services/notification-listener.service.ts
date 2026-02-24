import { Injectable, OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { NotificationsService } from './notifications.service';
import { NotificationType } from '../enums/notification-type.enum';

@Injectable()
export class NotificationListenerService implements OnModuleInit {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  onModuleInit() {
    this.setupEventListeners();
  }

  private setupEventListeners() {
    // Invitation events
    this.eventEmitter.on('invitation.created', (data: unknown) => {
      void this.handleInvitationCreated(
        data as {
          invitation: { id: string; email: string };
          workspace: { id: string; name: string };
          invitedBy: { name: string };
        },
      );
    });

    this.eventEmitter.on('invitation.accepted', (data: unknown) => {
      void this.handleInvitationAccepted(
        data as {
          invitation: {
            id: string;
            invitedById: string;
            invitedBy: { email: string };
          };
          workspace: { id: string; name: string };
          user: { id: string; name: string };
        },
      );
    });

    this.eventEmitter.on('invitation.declined', (data: unknown) => {
      void this.handleInvitationDeclined(
        data as {
          invitation: {
            id: string;
            invitedById: string;
            invitedBy: { email: string };
          };
          workspace: { id: string; name: string };
          user: { id: string; name: string };
        },
      );
    });

    // Task events
    this.eventEmitter.on('task.assigned', (data: unknown) => {
      void this.handleTaskAssigned(
        data as {
          task: {
            id: string;
            title: string;
            workspaceId: string;
            assigned_user_id: string;
            assignedUser: { email: string };
          };
          assignedBy: { name: string };
        },
      );
    });

    this.eventEmitter.on('task.commented', (data: unknown) => {
      void this.handleTaskCommented(
        data as {
          task: {
            id: string;
            title: string;
            workspaceId: string;
            assigned_user_id: string;
            assignedUser: { email: string };
          };
          comment: { id: string };
          commentedBy: { id: string; name: string };
        },
      );
    });

    this.eventEmitter.on('task.status_changed', (data: unknown) => {
      void this.handleTaskStatusChanged(
        data as {
          task: {
            id: string;
            title: string;
            workspaceId: string;
            assigned_user_id: string;
            assignedUser: { email: string };
          };
          oldStatus: string;
          newStatus: string;
          changedBy: { id: string; name: string };
        },
      );
    });

    // Workspace events
    this.eventEmitter.on('workspace.created', (data: unknown) => {
      void this.handleWorkspaceCreated(
        data as {
          workspace: { id: string; name: string };
          user: { id: string; name: string };
        },
      );
    });

    this.eventEmitter.on('workspace.member_joined', (data: unknown) => {
      this.handleWorkspaceMemberJoined(
        data as {
          workspaceId: string;
          userId: string;
          member: { id: string; name: string };
        },
      );
    });

    this.eventEmitter.on('workspace.member_left', (data: unknown) => {
      this.handleWorkspaceMemberLeft(
        data as { workspaceId: string; userId: string },
      );
    });
  }

  private async handleInvitationCreated(data: {
    invitation: { id: string; email: string };
    workspace: { id: string; name: string };
    invitedBy: { name: string };
  }) {
    const notification = await this.notificationsService.create({
      userId: data.invitation.email, // Will resolve to user ID
      type: NotificationType.INVITATION_CREATED,
      title: 'New Workspace Invitation',
      message: `You've been invited to join "${data.workspace.name}"`,
      data: {
        invitationId: data.invitation.id,
        workspaceId: data.workspace.id,
        invitedBy: data.invitedBy.name,
      },
    });

    if (notification) {
      this.sendEmailNotification(notification, data.invitation.email);
    }
  }

  private async handleInvitationAccepted(data: {
    invitation: {
      id: string;
      invitedById: string;
      invitedBy: { email: string };
    };
    workspace: { id: string; name: string };
    user: { id: string; name: string };
  }) {
    const notification = await this.notificationsService.create({
      userId: data.invitation.invitedById,
      type: NotificationType.INVITATION_ACCEPTED,
      title: 'Invitation Accepted',
      message: `${data.user.name} accepted your invitation to join "${data.workspace.name}"`,
      data: {
        invitationId: data.invitation.id,
        workspaceId: data.workspace.id,
        userId: data.user.id,
      },
    });

    if (notification) {
      this.sendEmailNotification(notification, data.invitation.invitedBy.email);
    }
  }

  private async handleInvitationDeclined(data: {
    invitation: {
      id: string;
      invitedById: string;
      invitedBy: { email: string };
    };
    workspace: { id: string; name: string };
    user: { id: string; name: string };
  }) {
    const notification = await this.notificationsService.create({
      userId: data.invitation.invitedById,
      type: NotificationType.INVITATION_DECLINED,
      title: 'Invitation Declined',
      message: `${data.user.name} declined your invitation to join "${data.workspace.name}"`,
      data: {
        invitationId: data.invitation.id,
        workspaceId: data.workspace.id,
        userId: data.user.id,
      },
    });

    if (notification) {
      this.sendEmailNotification(notification, data.invitation.invitedBy.email);
    }
  }

  private async handleTaskAssigned(data: {
    task: {
      id: string;
      title: string;
      workspaceId: string;
      assigned_user_id: string;
      assignedUser: { email: string };
    };
    assignedBy: { name: string };
  }) {
    if (!data.task.assigned_user_id) return;

    const notification = await this.notificationsService.create({
      userId: data.task.assigned_user_id,
      type: NotificationType.TASK_ASSIGNED,
      title: 'New Task Assigned',
      message: `You've been assigned to task: "${data.task.title}"`,
      data: {
        taskId: data.task.id,
        workspaceId: data.task.workspaceId,
        assignedBy: data.assignedBy.name,
      },
    });

    if (notification) {
      this.sendEmailNotification(notification, data.task.assignedUser.email);
    }
  }

  private async handleTaskCommented(data: {
    task: {
      id: string;
      title: string;
      workspaceId: string;
      assigned_user_id: string;
      assignedUser: { email: string };
    };
    comment: { id: string };
    commentedBy: { id: string; name: string };
  }) {
    // Notify task assigner (if not the commenter)
    if (
      data.task.assigned_user_id &&
      data.task.assigned_user_id !== data.commentedBy.id
    ) {
      const notification = await this.notificationsService.create({
        userId: data.task.assigned_user_id,
        type: NotificationType.TASK_COMMENTED,
        title: 'New Comment on Task',
        message: `${data.commentedBy.name} commented on: "${data.task.title}"`,
        data: {
          taskId: data.task.id,
          workspaceId: data.task.workspaceId,
          commentId: data.comment.id,
          commentedBy: data.commentedBy.name,
        },
      });

      if (notification) {
        this.sendEmailNotification(notification, data.task.assignedUser.email);
      }
    }
  }

  private async handleTaskStatusChanged(data: {
    task: {
      id: string;
      title: string;
      workspaceId: string;
      assigned_user_id: string;
      assignedUser: { email: string };
    };
    oldStatus: string;
    newStatus: string;
    changedBy: { id: string; name: string };
  }) {
    // Notify task assigner (if not the changer)
    if (
      data.task.assigned_user_id &&
      data.task.assigned_user_id !== data.changedBy.id
    ) {
      const notification = await this.notificationsService.create({
        userId: data.task.assigned_user_id,
        type: NotificationType.TASK_STATUS_CHANGED,
        title: 'Task Status Changed',
        message: `Task "${data.task.title}" status changed from ${data.oldStatus} to ${data.newStatus}`,
        data: {
          taskId: data.task.id,
          workspaceId: data.task.workspaceId,
          oldStatus: data.oldStatus,
          newStatus: data.newStatus,
          changedBy: data.changedBy.name,
        },
      });

      if (notification) {
        this.sendEmailNotification(notification, data.task.assignedUser.email);
      }
    }
  }

  private async handleWorkspaceCreated(data: {
    workspace: { id: string; name: string };
    user: { id: string; name: string };
  }) {
    await this.notificationsService.create({
      userId: data.user.id,
      type: NotificationType.WORKSPACE_CREATED,
      title: 'Workspace Created',
      message: `Your workspace "${data.workspace.name}" has been created successfully`,
      data: {
        workspaceId: data.workspace.id,
      },
    });
  }

  private handleWorkspaceMemberJoined(data: {
    workspaceId: string;
    userId: string;
    member: { id: string; name: string };
  }) {
    // This would notify other workspace members
    // Implementation depends on your workspace member structure
    console.log('Workspace member joined:', data);
  }

  private handleWorkspaceMemberLeft(data: {
    workspaceId: string;
    userId: string;
  }) {
    // This would notify workspace owner/other members
    console.log('Workspace member left:', data);
  }

  private sendEmailNotification(
    notification: { title: string },
    userEmail: string,
  ) {
    try {
      console.log(
        `Email notification sent to ${userEmail}:`,
        notification.title,
      );
    } catch (error) {
      console.error('Failed to send email notification:', error);
    }
  }
}
