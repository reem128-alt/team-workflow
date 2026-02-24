import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Invitation, InvitationStatus } from '../entities/invitation.entity';
import { User } from '../entities/user.entity';
import { Workspace } from '../entities/workspace.entity';
import { WorkspaceMember } from '../entities/workspace-member.entity';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { RespondInvitationDto } from './dto/respond-invitation.dto';
import { MailService } from '../mail/mail.service';
import { PaginationDto } from '../common/dto/pagination.dto';
import { PaginatedResponse } from '../common/dto/pagination.dto';
import { PaginationService } from '../common/services/pagination.service';
import * as crypto from 'crypto';

@Injectable()
export class InvitationsService {
  constructor(
    @InjectRepository(Invitation)
    private readonly invitationRepository: Repository<Invitation>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Workspace)
    private readonly workspaceRepository: Repository<Workspace>,
    @InjectRepository(WorkspaceMember)
    private readonly workspaceMemberRepository: Repository<WorkspaceMember>,
    private readonly mailService: MailService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(
    createInvitationDto: CreateInvitationDto,
    invitedBy: User,
  ): Promise<Invitation> {
    const { email, workspaceId, roleId, message } = createInvitationDto;

    // Check if workspace exists
    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
      relations: ['members'],
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    // Check if the inviter is a member of the workspace
    const inviterMembership = workspace.members.find(
      (member) => member.userId === invitedBy.id,
    );

    if (!inviterMembership) {
      throw new UnauthorizedException('You are not a member of this workspace');
    }

    // Check if user is already a member
    const existingUser = await this.userRepository.findOne({
      where: { email },
    });

    if (existingUser) {
      const existingMembership = workspace.members.find(
        (member) => member.userId === existingUser.id,
      );

      if (existingMembership) {
        throw new ConflictException(
          'User is already a member of this workspace',
        );
      }
    }

    // Check if there's already a pending invitation
    const existingInvitation = await this.invitationRepository.findOne({
      where: {
        email,
        workspaceId,
        status: InvitationStatus.PENDING,
      },
    });

    if (existingInvitation) {
      throw new ConflictException(
        'Invitation already sent to this email for this workspace',
      );
    }

    // Generate invitation token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // Expires in 7 days

    // Create invitation
    const invitation = this.invitationRepository.create({
      email,
      workspaceId,
      invitedById: invitedBy.id,
      roleId,
      token,
      expiresAt,
      message,
    });

    const savedInvitation = await this.invitationRepository.save(invitation);

    // Emit invitation created event
    this.eventEmitter.emit('invitation.created', {
      invitation: savedInvitation,
      workspace,
      invitedBy,
    });

    // Send invitation email
    await this.mailService.sendInvitationEmail(
      email,
      savedInvitation.token,
      workspace.name,
      invitedBy.name || invitedBy.email,
    );

    return savedInvitation;
  }

  async respondToInvitation(
    respondInvitationDto: RespondInvitationDto,
    user: User,
  ): Promise<Invitation> {
    const { invitationId, status } = respondInvitationDto;

    const invitation = await this.invitationRepository.findOne({
      where: { id: invitationId },
      relations: ['workspace', 'role'],
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException('Invitation is no longer pending');
    }

    if (invitation.email !== user.email) {
      throw new UnauthorizedException(
        'This invitation is not for your email address',
      );
    }

    if (invitation.expiresAt < new Date()) {
      throw new BadRequestException('Invitation has expired');
    }

    // Update invitation status
    invitation.status = status;
    await this.invitationRepository.save(invitation);

    // If accepted, add user to workspace
    if (status === InvitationStatus.ACCEPTED) {
      await this.addToWorkspace(invitation, user);
    }

    return invitation;
  }

  async respondByToken(
    token: string,
    status: InvitationStatus.ACCEPTED | InvitationStatus.DECLINED,
  ): Promise<Invitation> {
    const invitation = await this.invitationRepository.findOne({
      where: { token },
      relations: ['workspace', 'role'],
    });

    if (!invitation) {
      throw new NotFoundException('Invalid invitation token');
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException('Invitation is no longer pending');
    }

    if (invitation.expiresAt < new Date()) {
      throw new BadRequestException('Invitation has expired');
    }

    // Update invitation status
    invitation.status = status;
    await this.invitationRepository.save(invitation);

    // If accepted, find or create user and add to workspace
    if (status === InvitationStatus.ACCEPTED) {
      const user = await this.userRepository.findOne({
        where: { email: invitation.email },
      });

      if (!user) {
        // User needs to register first
        throw new BadRequestException(
          'Please register an account before accepting the invitation',
        );
      }

      await this.addToWorkspace(invitation, user);
    }

    return invitation;
  }

  async findByWorkspace(
    workspaceId: string,
    user: User,
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Invitation>> {
    // Check if user is a member of the workspace
    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
      relations: ['members'],
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    const isMember = workspace.members.some(
      (member) => member.userId === user.id,
    );
    if (!isMember) {
      throw new UnauthorizedException('You are not a member of this workspace');
    }

    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    // Get total count
    const total = await this.invitationRepository.count({
      where: { workspaceId },
    });

    // Get paginated data
    const data = await this.invitationRepository.find({
      where: { workspaceId },
      relations: ['invitedBy', 'role'],
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    // Calculate pagination meta
    const totalPages = Math.ceil(total / limit);
    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async findByUser(
    user: User,
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Invitation>> {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    // For super admins, show all invitations regardless of email
    const isSuperAdmin = user.isSuperAdmin;
    const whereCondition = isSuperAdmin
      ? {} // No filter for super admins
      : { email: user.email, status: InvitationStatus.PENDING }; // Filter for regular users

    console.log('User is super admin:', isSuperAdmin);
    console.log('User email:', user.email);

    // Get total count
    const total = await this.invitationRepository.count({
      where: whereCondition,
    });

    // Get paginated data
    const data = await this.invitationRepository.find({
      where: whereCondition,
      relations: ['workspace', 'invitedBy', 'role'],
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    // Calculate pagination meta
    const totalPages = Math.ceil(total / limit);
    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async cancelInvitation(invitationId: string, user: User): Promise<void> {
    const invitation = await this.invitationRepository.findOne({
      where: { id: invitationId },
      relations: ['workspace'],
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    // Check if user is the inviter or a workspace admin
    if (invitation.invitedById !== user.id) {
      const workspace = await this.workspaceRepository.findOne({
        where: { id: invitation.workspaceId },
        relations: ['members', 'members.role'],
      });

      if (!workspace) {
        throw new NotFoundException('Workspace not found');
      }

      const userMembership = workspace.members.find(
        (member) => member.userId === user.id,
      );

      if (!userMembership || userMembership.role.name !== 'admin') {
        throw new UnauthorizedException(
          'You can only cancel your own invitations',
        );
      }
    }

    await this.invitationRepository.remove(invitation);
  }

  async findAll(
    user: User,
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Invitation>> {
    // Only super admins can view all invitations
    if (!user.isSuperAdmin) {
      throw new UnauthorizedException(
        'Only super admins can view all invitations',
      );
    }

    const query = this.invitationRepository
      .createQueryBuilder('invitation')
      .leftJoinAndSelect('invitation.workspace', 'workspace')
      .leftJoinAndSelect('invitation.invitedBy', 'invitedBy')
      .leftJoinAndSelect('invitation.role', 'role');

    return PaginationService.paginate(query, paginationDto);
  }

  private async addToWorkspace(
    invitation: Invitation,
    user: User,
  ): Promise<void> {
    const workspaceMember = this.workspaceMemberRepository.create({
      userId: user.id,
      workspaceId: invitation.workspaceId,
      roleId: invitation.roleId,
    });

    await this.workspaceMemberRepository.save(workspaceMember);
  }
}
