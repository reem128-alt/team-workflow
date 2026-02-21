import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { type Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { InvitationsService } from './invitations.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { RespondInvitationDto } from './dto/respond-invitation.dto';
import { InvitationStatus } from '../entities/invitation.entity';
import { User } from '../entities/user.entity';
import { PaginationDto } from '../common/dto/pagination.dto';
import { PaginatedResponse } from '../common/dto/pagination.dto';
import { Invitation } from '../entities/invitation.entity';

interface RequestWithUser extends Request {
  user: User;
}

@ApiTags('invitations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new invitation' })
  @ApiResponse({ status: 201, description: 'Invitation created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 409, description: 'Invitation already exists' })
  async create(
    @Body() createInvitationDto: CreateInvitationDto,
    @Req() req: RequestWithUser,
  ) {
    return this.invitationsService.create(createInvitationDto, req.user);
  }

  @Post('respond')
  @ApiOperation({ summary: 'Respond to an invitation' })
  @ApiResponse({
    status: 200,
    description: 'Invitation responded successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Invitation not found' })
  async respond(
    @Body() respondInvitationDto: RespondInvitationDto,
    @Req() req: RequestWithUser,
  ) {
    return this.invitationsService.respondToInvitation(
      respondInvitationDto,
      req.user,
    );
  }

  @Post('respond-by-token')
  @ApiOperation({
    summary: 'Respond to an invitation by token (public endpoint)',
  })
  @ApiResponse({
    status: 200,
    description: 'Invitation responded successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Invitation not found' })
  async respondByToken(
    @Query('token') token: string,
    @Query('status')
    status: InvitationStatus.ACCEPTED | InvitationStatus.DECLINED,
  ) {
    return this.invitationsService.respondByToken(token, status);
  }

  @Get('workspace/:workspaceId')
  @ApiOperation({
    summary: 'Get all invitations for a workspace with pagination',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({
    status: 200,
    description: 'Invitations retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Workspace not found' })
  async findByWorkspace(
    @Param('workspaceId') workspaceId: string,
    @Query() paginationDto: PaginationDto,
    @Req() req: RequestWithUser,
  ): Promise<PaginatedResponse<Invitation>> {
    return this.invitationsService.findByWorkspace(
      workspaceId,
      req.user,
      paginationDto,
    );
  }

  @Get('my-invitations')
  @ApiOperation({
    summary: 'Get all invitations for the current user with pagination',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({
    status: 200,
    description: 'Invitations retrieved successfully',
  })
  async findByUser(
    @Query() paginationDto: PaginationDto,
    @Req() req: RequestWithUser,
  ): Promise<PaginatedResponse<Invitation>> {
    return this.invitationsService.findByUser(req.user, paginationDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all invitations (Super Admin only)',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({
    status: 200,
    description: 'All invitations retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Super Admin only' })
  async findAll(
    @Query() paginationDto: PaginationDto,
    @Req() req: RequestWithUser,
  ): Promise<PaginatedResponse<Invitation>> {
    return this.invitationsService.findAll(req.user, paginationDto);
  }

  @Delete(':invitationId')
  @ApiOperation({ summary: 'Cancel an invitation' })
  @ApiResponse({
    status: 200,
    description: 'Invitation cancelled successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Invitation not found' })
  async cancel(
    @Param('invitationId') invitationId: string,
    @Req() req: RequestWithUser,
  ) {
    await this.invitationsService.cancelInvitation(invitationId, req.user);
    return { message: 'Invitation cancelled successfully' };
  }
}
