export enum NotificationType {
  INVITATION_CREATED = 'invitation_created',
  INVITATION_ACCEPTED = 'invitation_accepted',
  INVITATION_DECLINED = 'invitation_declined',
  TASK_ASSIGNED = 'task_assigned',
  TASK_COMMENTED = 'task_commented',
  TASK_STATUS_CHANGED = 'task_status_changed',
  BOARD_CREATED = 'board_created',
  BOARD_UPDATED = 'board_updated',
  BOARD_DELETED = 'board_deleted',
  WORKSPACE_CREATED = 'workspace_created',
  WORKSPACE_MEMBER_JOINED = 'workspace_member_joined',
  WORKSPACE_MEMBER_LEFT = 'workspace_member_left',
}
