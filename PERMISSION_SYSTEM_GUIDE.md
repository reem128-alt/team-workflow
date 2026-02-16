# Permission System Implementation Guide

## Overview
This guide explains how to apply role-based permissions to all endpoints in the SaaS application.

## Permission System Components

### 1. Permission Constants (`src/auth/constants/permissions.constants.ts`)
- Defines all available permissions as constants
- Groups permissions by resource type (workspace, board, task, etc.)
- Includes predefined permission sets for common roles

### 2. Permissions Guard (`src/auth/guards/permissions.guard.ts`)
- Implements permission checking logic
- Extracts workspace and resource context from requests
- Works with the PermissionsService to validate user permissions

### 3. Permissions Service (`src/auth/services/permissions.service.ts`)
- Core permission checking logic
- Handles workspace-specific and global permissions
- Supports wildcard permissions and resource ownership

### 4. Permissions Decorator (`src/auth/decorators/permissions.decorator.ts`)
- Used to specify required permissions for endpoints
- Applied to controller methods

## Applying Permissions to Controllers

### Step 1: Add Imports
```typescript
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/constants/permissions.constants';
```

### Step 2: Add Guard to Controller
```typescript
@UseGuards(JwtAuthGuard, PermissionsGuard)
```

### Step 3: Apply Permissions to Endpoints
```typescript
@Get()
@Permissions(PERMISSIONS.WORKSPACE_READ)
findAll() {
  return this.workspacesService.findAll();
}

@Post()
@Permissions(PERMISSIONS.WORKSPACE_WRITE)
create(@Body() createWorkspaceDto: CreateWorkspaceDto) {
  return this.workspacesService.create(createWorkspaceDto);
}
```

## Permission Mapping by Resource

### Workspace Permissions
- `WORKSPACE_READ` - View workspaces
- `WORKSPACE_WRITE` - Create/update workspaces
- `WORKSPACE_DELETE` - Delete workspaces
- `WORKSPACE_MANAGE_MEMBERS` - Manage workspace members
- `WORKSPACE_MANAGE_ROLES` - Manage workspace roles

### Board Permissions
- `BOARD_READ` - View boards
- `BOARD_WRITE` - Create/update boards
- `BOARD_DELETE` - Delete boards

### Task Permissions
- `TASK_READ` - View tasks
- `TASK_WRITE` - Create/update tasks
- `TASK_DELETE` - Delete tasks
- `TASK_ASSIGN` - Assign tasks to users

### User Permissions
- `USER_READ` - View users
- `USER_WRITE` - Update users
- `USER_DELETE` - Delete users

### Comment Permissions
- `COMMENT_READ` - View comments
- `COMMENT_WRITE` - Create/update comments
- `COMMENT_DELETE` - Delete comments

### Automation Permissions
- `AUTOMATION_READ` - View automations
- `AUTOMATION_WRITE` - Create/update automations
- `AUTOMATION_DELETE` - Delete automations

### Activity Log Permissions
- `ACTIVITY_LOG_READ` - View activity logs

### Invitation Permissions
- `INVITATION_READ` - View invitations
- `INVITATION_WRITE` - Create/update invitations
- `INVITATION_DELETE` - Delete invitations

### Plan Permissions
- `PLAN_READ` - View plans
- `PLAN_WRITE` - Create/update plans
- `PLAN_DELETE` - Delete plans

### Role Permissions
- `ROLE_READ` - View roles
- `ROLE_WRITE` - Create/update roles
- `ROLE_DELETE` - Delete roles

## Role-Based Permission Sets

### Owner Role
Full access to all workspace resources including management capabilities.

### Admin Role
Can manage most resources but cannot delete the workspace or manage roles.

### Member Role
Can read and write to most resources but cannot manage members or delete critical resources.

### Viewer Role
Read-only access to most resources.

## Implementation Examples

### Workspaces Controller
```typescript
@ApiTags('Workspaces')
@ApiBearerAuth()
@Controller('workspaces')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class WorkspacesController {
  @Get()
  @Permissions(PERMISSIONS.WORKSPACE_READ)
  findAll() {
    return this.workspacesService.findAll();
  }

  @Post()
  @Permissions(PERMISSIONS.WORKSPACE_WRITE)
  create(@Body() createWorkspaceDto: CreateWorkspaceDto) {
    return this.workspacesService.create(createWorkspaceDto);
  }

  @Patch(':id')
  @Permissions(PERMISSIONS.WORKSPACE_WRITE)
  update(@Param('id') id: string, @Body() updateWorkspaceDto: UpdateWorkspaceDto) {
    return this.workspacesService.update(id, updateWorkspaceDto);
  }

  @Delete(':id')
  @Permissions(PERMISSIONS.WORKSPACE_DELETE)
  remove(@Param('id') id: string) {
    return this.workspacesService.remove(id);
  }
}
```

### Boards Controller
```typescript
@ApiTags('Boards')
@Controller('boards')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class BoardsController {
  @Get()
  @Permissions(PERMISSIONS.BOARD_READ)
  findAll(@Query() paginationDto: PaginationDto) {
    return this.boardsService.findAll(paginationDto);
  }

  @Post()
  @Permissions(PERMISSIONS.BOARD_WRITE)
  create(@Body() createBoardDto: CreateBoardDto) {
    return this.boardsService.create(createBoardDto);
  }

  @Patch(':id')
  @Permissions(PERMISSIONS.BOARD_WRITE)
  update(@Param('id') id: string, @Body() updateBoardDto: UpdateBoardDto) {
    return this.boardsService.update(id, updateBoardDto);
  }

  @Delete(':id')
  @Permissions(PERMISSIONS.BOARD_DELETE)
  remove(@Param('id') id: string) {
    return this.boardsService.remove(id);
  }
}
```

## Special Permission Features

### Resource Ownership
Users can access their own resources if they have the `OWNER_RESOURCE` permission:
```typescript
@Permissions(PERMISSIONS.USER_READ, PERMISSIONS.OWNER_RESOURCE)
findOne(@Param('id') id: string) {
  return this.usersService.findOne(id);
}
```

### Wildcard Permissions
- `read:*` - Read access to all resources
- `write:*` - Write access to all resources
- `*:*` - Full access to all resources (super admin)

### Task Assignment
Users can access tasks assigned to them:
```typescript
@Permissions(PERMISSIONS.TASK_READ, PERMISSIONS.OWNER_RESOURCE)
findMyTasks(@Req() req: Request) {
  return this.tasksService.findByAssignee(req.user.id);
}
```

## Testing Permissions

To test permissions, you can:

1. Create users with different roles
2. Make requests with different user tokens
3. Verify that:
   - Users can only access endpoints they have permissions for
   - Users can only access resources in their workspaces
   - Resource ownership works correctly
   - Wildcard permissions work as expected

## Migration Steps

1. **Update Auth Module** - Already done
2. **Apply to Controllers** - Follow the examples above for each controller
3. **Update Services** - Ensure services check workspace membership
4. **Test** - Verify permissions work correctly
5. **Update Frontend** - Handle 403 Forbidden responses appropriately

## Security Considerations

- Always validate workspace membership before granting permissions
- Use resource ownership checks for user-specific resources
- Implement proper error handling for permission denied scenarios
- Log permission checks for audit purposes
- Consider rate limiting for sensitive operations
