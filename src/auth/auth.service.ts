import {
  Injectable,
  UnauthorizedException,
  forwardRef,
  Inject,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { User } from '../entities/user.entity';
import { MemberStatus } from '../entities/workspace-member.entity';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { AuthResponse } from './dto/auth-response.dto';

@Injectable()
export class AuthService {
  constructor(
    @Inject(forwardRef(() => UsersService))
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validateUser(
    email: string,
    password: string,
  ): Promise<Omit<User, 'password'> | null> {
    const user = await this.usersService.findByEmail(email);
    if (user && (await bcrypt.compare(password, user.password))) {
      const result = { ...user } as Partial<User>;
      delete result.password;
      return result as Omit<User, 'password'>;
    }
    return null;
  }

  async login(loginDto: LoginDto): Promise<AuthResponse> {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { email: user.email, sub: user.id };

    // Get user with role information
    const userWithRole = await this.usersService.findByEmail(loginDto.email);

    let roleInfo:
      | {
          id: string;
          name: string;
          permissions: Record<string, any>;
          workspace: { id: string; name: string };
        }
      | undefined = undefined;
    if (
      userWithRole?.workspaceMembers &&
      userWithRole.workspaceMembers.length > 0
    ) {
      // Get the first active workspace membership with role
      const activeMembership = userWithRole.workspaceMembers.find(
        (member) => member.status === MemberStatus.ACTIVE && member.role,
      );

      if (activeMembership?.role && activeMembership.workspace) {
        roleInfo = {
          id: activeMembership.role.id,
          name: activeMembership.role.name,
          permissions: activeMembership.role.permissions,
          workspace: {
            id: activeMembership.workspace.id,
            name: activeMembership.workspace.name,
          },
        };
      }
    }

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isSuperAdmin: user.isSuperAdmin || false,
        ...(roleInfo ? { role: roleInfo } : {}),
      },
    };
  }

  async register(registerDto: RegisterDto): Promise<AuthResponse> {
    const existingUser = await this.usersService.findByEmail(registerDto.email);
    if (existingUser) {
      throw new UnauthorizedException('User already exists');
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);
    const user = await this.usersService.create({
      email: registerDto.email,
      name: registerDto.name,
      password: hashedPassword,
    });

    const payload = { email: user.email, sub: user.id };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isSuperAdmin: false,
      },
    };
  }
}
