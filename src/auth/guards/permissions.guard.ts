import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { PermissionsService } from '../services/permissions.service';
import { User } from '../../entities/user.entity';

interface AuthenticatedRequest {
  user?: User;
  params: {
    workspaceId?: string;
    id?: string;
    userId?: string;
    assignedUserId?: string;
    [key: string]: any;
  };
  body: {
    workspaceId?: string;
    userId?: string;
    assigned_user_id?: string;
    [key: string]: any;
  };
  query: {
    workspaceId?: string;
    [key: string]: any;
  };
  originalUrl?: string;
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private permissionsService: PermissionsService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user) {
      return false;
    }

    // Extract workspace ID from various sources
    const workspaceId =
      request.params?.workspaceId ||
      (request.params?.id && this.extractWorkspaceFromContext(request)) ||
      request.body?.workspaceId ||
      request.query?.workspaceId;

    // Extract resource owner ID for ownership checks
    const resourceOwnerId =
      request.params?.userId ||
      request.body?.userId ||
      request.params?.assignedUserId ||
      request.body?.assigned_user_id;

    return this.permissionsService.checkPermissions(
      user,
      requiredPermissions,
      workspaceId,
      resourceOwnerId,
    );
  }

  private extractWorkspaceFromContext(
    request: AuthenticatedRequest,
  ): string | null {
    // Try to extract workspace from context based on the endpoint
    // This is a simplified approach - you might want to make this more sophisticated
    if (request.originalUrl?.includes('/workspaces/')) {
      const match = request.originalUrl.match(/\/workspaces\/([^/]+)/);
      return match ? match[1] : null;
    }
    return null;
  }
}
