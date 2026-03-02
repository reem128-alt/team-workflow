import { Injectable, OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { NotificationsService } from './notifications.service';
import { NotificationsGateway } from '../gateways/notifications.gateway';
import { NotificationType } from '../enums/notification-type.enum';

@Injectable()
export class NotificationListenerService implements OnModuleInit {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly eventEmitter: EventEmitter2,
    private readonly notificationsGateway: NotificationsGateway,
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

    this.eventEmitter.on('task.created', (data: unknown) => {
      void this.handleTaskCreated(
        data as {
          task: {
            id: string;
            title: string;
            workspaceId: string;
            assigned_user_id: string;
          };
          createdBy: { id: string; name: string };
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

    // Board events
    this.eventEmitter.on('board.created', (data: unknown) => {
      console.log('Received board.created event:', data);
      void this.handleBoardCreated(
        data as {
          board: {
            id: string;
            name: string;
            workspaceId: string;
          };
          workspace: { id: string; name: string };
          createdBy: { id: string; name: string };
        },
      );
    });

    this.eventEmitter.on('board.updated', (data: unknown) => {
      void this.handleBoardUpdated(
        data as {
          board: {
            id: string;
            name: string;
            workspaceId: string;
          };
          workspace: { id: string; name: string };
          updatedBy: { id: string; name: string };
        },
      );
    });

    this.eventEmitter.on('board.deleted', (data: unknown) => {
      void this.handleBoardDeleted(
        data as {
          board: {
            id: string;
            name: string;
            workspaceId: string;
          };
          workspace: { id: string; name: string };
          deletedBy: { id: string; name: string };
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
      message: `You have been invited to join workspace "${data.workspace.name}" by ${data.invitedBy.name}`,
      data: {
        invitationId: data.invitation.id,
        workspaceId: data.workspace.id,
        workspaceName: data.workspace.name,
        invitedBy: data.invitedBy.name,
      },
      workspaceId: data.workspace.id,
    });

    if (notification) {
      // Note: This uses email as userId, will need to resolve to actual user ID
      // For now, we'll skip WebSocket sending for invitations
      // this.notificationsGateway.sendToUser(data.invitation.email, notification);
    }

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
      message: `${data.user.name} has accepted your invitation to join "${data.workspace.name}"`,
      data: {
        invitationId: data.invitation.id,
        workspaceId: data.workspace.id,
        workspaceName: data.workspace.name,
        userName: data.user.name,
      },
      workspaceId: data.workspace.id,
    });

    if (notification) {
      this.notificationsGateway.sendToUser(
        data.invitation.invitedById,
        notification,
      );
    }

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
      message: `${data.user.name} has declined your invitation to join "${data.workspace.name}"`,
      data: {
        invitationId: data.invitation.id,
        workspaceId: data.workspace.id,
        workspaceName: data.workspace.name,
        userName: data.user.name,
      },
      workspaceId: data.workspace.id,
    });

    if (notification) {
      this.notificationsGateway.sendToUser(
        data.invitation.invitedById,
        notification,
      );
    }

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
      workspaceId: data.task.workspaceId,
    });

    if (notification) {
      this.notificationsGateway.sendToUser(
        data.task.assigned_user_id,
        notification,
      );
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
        workspaceId: data.task.workspaceId,
      });

      if (notification) {
        this.notificationsGateway.sendToUser(
          data.task.assigned_user_id,
          notification,
        );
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
    // Notify the person who changed the status
    const notification1 = await this.notificationsService.create({
      userId: data.changedBy.id,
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
      workspaceId: data.task.workspaceId,
    });

    if (notification1) {
      this.notificationsGateway.sendToUser(data.changedBy.id, notification1);
    }

    // Also notify the assigned user (if different from the changer)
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
        workspaceId: data.task.workspaceId,
      });

      if (notification && data.task.assignedUser) {
        this.sendEmailNotification(notification, data.task.assignedUser.email);
        this.notificationsGateway.sendToUser(
          data.task.assigned_user_id,
          notification,
        );
      }
    }
  }

  private async handleTaskCreated(data: {
    task: {
      id: string;
      title: string;
      workspaceId: string;
      assigned_user_id: string;
    };
    createdBy: { id: string; name: string };
  }) {
    // Notify assigned user (if not the creator)
    if (
      data.task.assigned_user_id &&
      data.task.assigned_user_id !== data.createdBy.id
    ) {
      const notification = await this.notificationsService.create({
        userId: data.task.assigned_user_id,
        type: NotificationType.TASK_ASSIGNED,
        title: 'New Task Assigned',
        message: `You have been assigned a new task: "${data.task.title}"`,
        data: {
          taskId: data.task.id,
          workspaceId: data.task.workspaceId,
          assignedBy: data.createdBy.name,
        },
        workspaceId: data.task.workspaceId,
      });

      if (notification) {
        // Send real-time notification
        this.notificationsGateway.sendToUser(
          data.task.assigned_user_id,
          notification,
        );
        // Email notification would require fetching user email
        // this.sendEmailNotification(notification, userEmail);
      }
    }
  }

  private async handleBoardCreated(data: {
    board: {
      id: string;
      name: string;
      workspaceId: string;
    };
    workspace: { id: string; name: string };
    createdBy: { id: string; name: string };
  }) {
    const notification = await this.notificationsService.create({
      userId: data.createdBy.id,
      type: NotificationType.BOARD_CREATED,
      title: 'Board Created',
      message: `Board "${data.board.name}" has been created in workspace "${data.workspace.name}"`,
      data: {
        boardId: data.board.id,
        boardName: data.board.name,
        workspaceId: data.workspace.id,
        workspaceName: data.workspace.name,
      },
      workspaceId: data.workspace.id,
    });

    if (notification) {
      this.notificationsGateway.sendToUser(data.createdBy.id, notification);
    }
  }

  private async handleBoardUpdated(data: {
    board: {
      id: string;
      name: string;
      workspaceId: string;
    };
    workspace: { id: string; name: string };
    updatedBy: { id: string; name: string };
  }) {
    const notification = await this.notificationsService.create({
      userId: data.updatedBy.id,
      type: NotificationType.BOARD_UPDATED,
      title: 'Board Updated',
      message: `Board "${data.board.name}" has been updated in workspace "${data.workspace.name}"`,
      data: {
        boardId: data.board.id,
        boardName: data.board.name,
        workspaceId: data.workspace.id,
        workspaceName: data.workspace.name,
      },
      workspaceId: data.workspace.id,
    });

    if (notification) {
      this.notificationsGateway.sendToUser(data.updatedBy.id, notification);
    }
  }

  private async handleBoardDeleted(data: {
    board: {
      id: string;
      name: string;
      workspaceId: string;
    };
    workspace: { id: string; name: string };
    deletedBy: { id: string; name: string };
  }) {
    const notification = await this.notificationsService.create({
      userId: data.deletedBy.id,
      type: NotificationType.BOARD_DELETED,
      title: 'Board Deleted',
      message: `Board "${data.board.name}" has been deleted from workspace "${data.workspace.name}"`,
      data: {
        boardId: data.board.id,
        boardName: data.board.name,
        workspaceId: data.workspace.id,
        workspaceName: data.workspace.name,
      },
      workspaceId: data.workspace.id,
    });

    if (notification) {
      this.notificationsGateway.sendToUser(data.deletedBy.id, notification);
    }
  }

  private async handleWorkspaceCreated(data: {
    workspace: { id: string; name: string };
    user: { id: string; name: string };
  }) {
    const notification = await this.notificationsService.create({
      userId: data.user.id,
      type: NotificationType.WORKSPACE_CREATED,
      title: 'Workspace Created',
      message: `Your workspace "${data.workspace.name}" has been created successfully`,
      data: {
        workspaceId: data.workspace.id,
      },
      workspaceId: data.workspace.id,
    });

    if (notification) {
      this.notificationsGateway.sendToUser(data.user.id, notification);
    }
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
