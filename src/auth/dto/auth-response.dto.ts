import { ApiProperty } from '@nestjs/swagger';

export class AuthResponse {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'JWT access token',
  })
  access_token: string;

  @ApiProperty({
    example: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'user@example.com',
      name: 'John Doe',
      role: {
        id: '456e7890-e12b-34d5-a678-426614174111',
        name: 'Owner',
        permissions: {
          task: { actions: ['read', 'write', 'delete', 'assign'] },
          board: { actions: ['read', 'write', 'delete'] },
          workspace: {
            actions: [
              'read',
              'write',
              'delete',
              'manage_members',
              'manage_roles',
            ],
          },
        },
      },
    },
    description: 'User information with role',
  })
  user: {
    id: string;
    email: string;
    name: string;
    photo?: string;
    isSuperAdmin: boolean;
    role?: {
      id: string;
      name: string;
      permissions: Record<string, any>;
      workspace: {
        id: string;
        name: string;
      };
    };
  };
}
