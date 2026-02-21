import { Injectable } from '@nestjs/common';
import { User } from '../../entities/user.entity';
import { WorkspaceMember } from '../../entities/workspace-member.entity';
import { Role } from '../../entities/role.entity';
import { MemberStatus } from '../../entities/workspace-member.entity';

export interface PermissionCheck {
  resource: string;
  action: string;
  workspaceId?: string;
  resourceOwnerId?: string;
}

interface Permission {
  actions: string[];
  resource?: string;
}

@Injectable()
export class PermissionsService {
  /**
   * Check if a user has specific permissions for a workspace
   */
  checkPermissions(
    user: User,
    permissions: string[],
    workspaceId?: string,
    resourceOwnerId?: string,
  ): boolean {
    if (!workspaceId) {
      return this.checkGlobalPermissions(user, permissions);
    }

    return this.checkWorkspacePermissions(
      user,
      workspaceId,
      permissions,
      resourceOwnerId,
    );
  }

  /**
   * Check if user can perform a specific action on any resource
   * Implements default-deny: if permission is not explicitly granted, deny access
   */
  canPerformAction(
    user: User,
    action: string,
    resource: string,
    workspaceId?: string,
    resourceOwnerId?: string,
  ): boolean {
    const permission = `${action}:${resource}`;

    if (!workspaceId) {
      // Global resources - only super admins can access
      return this.isSuperAdmin(user);
    }

    // Workspace-specific resources
    const userPermissions = this.getUserWorkspacePermissions(user, workspaceId);

    // Default-deny: if no permissions exist, deny
    if (userPermissions.length === 0) {
      return false;
    }

    // Check if the specific permission is granted
    return this.hasPermission(
      userPermissions,
      permission,
      user.id,
      resourceOwnerId,
    );
  }

  /**
   * Get user's permissions for a specific workspace
   */
  getUserWorkspacePermissions(user: User, workspaceId: string): string[] {
    const membership = user.workspaceMembers?.find(
      (member: WorkspaceMember) =>
        member.workspaceId === workspaceId &&
        member.status === MemberStatus.ACTIVE,
    );

    if (!membership || !membership.role) {
      return [];
    }

    return this.extractPermissions(membership.role.permissions);
  }

  /**
   * Check if user is member of workspace
   */
  isWorkspaceMember(user: User, workspaceId: string): boolean {
    return (
      user.workspaceMembers?.some(
        (member: WorkspaceMember) =>
          member.workspaceId === workspaceId &&
          member.status === MemberStatus.ACTIVE,
      ) || false
    );
  }

  /**
   * Get user's role in workspace
   */
  getUserWorkspaceRole(user: User, workspaceId: string): Role | null {
    const membership = user.workspaceMembers?.find(
      (member: WorkspaceMember) =>
        member.workspaceId === workspaceId &&
        member.status === MemberStatus.ACTIVE,
    );

    return membership?.role || null;
  }

  private checkGlobalPermissions(
    user: User,
    requiredPermissions: string[],
  ): boolean {
    // Super admins have global access
    if (this.isSuperAdmin(user)) {
      return requiredPermissions.length > 0;
    }

    // For workspace-related permissions, check if user has the permission in ANY workspace
    const isWorkspacePermission = requiredPermissions.some((perm) =>
      perm.includes(':workspace'),
    );

    if (isWorkspacePermission && user.workspaceMembers) {
      // Check if user has the required permission in at least one workspace
      return user.workspaceMembers.some((member) => {
        if (member.status !== MemberStatus.ACTIVE || !member.role) {
          return false;
        }
        const permissions = this.extractPermissions(member.role.permissions);
        return requiredPermissions.every((perm) =>
          this.hasPermission(permissions, perm, user.id),
        );
      });
    }

    // Default-deny for other global permissions
    return false;
  }

  private checkWorkspacePermissions(
    user: User,
    workspaceId: string,
    requiredPermissions: string[],
    resourceOwnerId?: string,
  ): boolean {
    const userPermissions = this.getUserWorkspacePermissions(user, workspaceId);

    if (userPermissions.length === 0) {
      return false;
    }

    // Check each required permission
    return requiredPermissions.every((permission) =>
      this.hasPermission(userPermissions, permission, user.id, resourceOwnerId),
    );
  }

  private extractPermissions(rolePermissions: Record<string, any>): string[] {
    const permissions: string[] = [];

    Object.entries(rolePermissions).forEach(([resourceKey, permission]) => {
      if (this.isValidPermission(permission)) {
        permission.actions.forEach((action: string) => {
          const perm = `${action}:${resourceKey}`;
          permissions.push(perm);
        });
      }
    });

    console.log('Extracted permissions:', permissions);
    return permissions;
  }

  private isValidPermission(permission: unknown): permission is Permission {
    return (
      !!permission &&
      typeof permission === 'object' &&
      'actions' in permission &&
      Array.isArray((permission as { actions: unknown }).actions) &&
      (permission as { actions: unknown[] }).actions.every(
        (action: unknown) => typeof action === 'string',
      )
    );
  }

  private hasPermission(
    userPermissions: string[],
    requiredPermission: string,
    userId: string,
    resourceOwnerId?: string,
  ): boolean {
    // Exact match
    if (userPermissions.includes(requiredPermission)) {
      return true;
    }

    // Wildcard permissions
    const [action, resource] = requiredPermission.split(':');
    // Check for wildcard action on specific resource
    if (userPermissions.includes(`*:${resource}`)) {
      return true;
    }

    // Check for specific action on all resources
    if (userPermissions.includes(`${action}:*`)) {
      return true;
    }

    // Check for super admin
    if (userPermissions.includes('*:*')) {
      return true;
    }

    // Resource ownership check
    if (
      resourceOwnerId &&
      userId === resourceOwnerId &&
      userPermissions.includes('owner:resource')
    ) {
      return true;
    }

    return false;
  }

  private isSuperAdmin(user: User): boolean {
    // You can implement super admin logic here
    // For now, we'll check if user has a specific flag or role
    return user.isSuperAdmin || false;
  }
}
