import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { Workspace } from '../entities/workspace.entity';
import { Task } from '../entities/task.entity';
import { Invitation } from '../entities/invitation.entity';
import { Board } from '../entities/board.entity';
import { TaskStatus } from '../entities/task.entity';
import { InvitationStatus } from '../entities/invitation.entity';

@Injectable()
export class StatisticsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Workspace)
    private readonly workspaceRepository: Repository<Workspace>,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    @InjectRepository(Invitation)
    private readonly invitationRepository: Repository<Invitation>,
    @InjectRepository(Board)
    private readonly boardRepository: Repository<Board>,
  ) {}

  async getGeneralStatistics() {
    const [
      totalUsers,
      totalWorkspaces,
      totalTasks,
      totalInvitations,
      totalBoards,
    ] = await Promise.all([
      this.userRepository
        .createQueryBuilder('user')
        .where('user.deleted_at IS NULL')
        .getCount(),
      this.workspaceRepository
        .createQueryBuilder('workspace')
        .where('workspace.deleted_at IS NULL')
        .getCount(),
      this.taskRepository
        .createQueryBuilder('task')
        .where('task.deleted_at IS NULL')
        .getCount(),
      this.invitationRepository
        .createQueryBuilder('invitation')
        .where('invitation.deleted_at IS NULL')
        .getCount(),
      this.boardRepository
        .createQueryBuilder('board')
        .where('board.deleted_at IS NULL')
        .getCount(),
    ]);

    return {
      users: totalUsers,
      workspaces: totalWorkspaces,
      tasks: totalTasks,
      invitations: totalInvitations,
      boards: totalBoards,
    };
  }

  async getTaskStatistics() {
    const [
      totalTasks,
      tasksByStatus,
      tasksByPriority,
      recentlyCreatedTasks,
      recentlyCompletedTasks,
    ] = await Promise.all([
      this.taskRepository
        .createQueryBuilder('task')
        .where('task.deleted_at IS NULL')
        .getCount(),
      this.getTasksByStatus(),
      this.getTasksByPriority(),
      this.getRecentlyCreatedTasks(),
      this.getRecentlyCompletedTasks(),
    ]);

    return {
      total: totalTasks,
      byStatus: tasksByStatus,
      byPriority: tasksByPriority,
      recentlyCreated: recentlyCreatedTasks,
      recentlyCompleted: recentlyCompletedTasks,
    };
  }

  async getInvitationStatistics() {
    const [
      totalInvitations,
      invitationsByStatus,
      pendingInvitations,
      recentlyCreatedInvitations,
    ] = await Promise.all([
      this.invitationRepository
        .createQueryBuilder('invitation')
        .where('invitation.deleted_at IS NULL')
        .getCount(),
      this.getInvitationsByStatus(),
      this.invitationRepository
        .createQueryBuilder('invitation')
        .where('invitation.status = :status', {
          status: InvitationStatus.PENDING,
        })
        .andWhere('invitation.deleted_at IS NULL')
        .getCount(),
      this.getRecentlyCreatedInvitations(),
    ]);

    return {
      total: totalInvitations,
      byStatus: invitationsByStatus,
      pending: pendingInvitations,
      recentlyCreated: recentlyCreatedInvitations,
    };
  }

  async getWorkspaceStatistics() {
    const [
      totalWorkspaces,
      recentlyCreatedWorkspaces,
      workspacesWithMostTasks,
      workspacesWithMostMembers,
    ] = await Promise.all([
      this.workspaceRepository
        .createQueryBuilder('workspace')
        .where('workspace.deleted_at IS NULL')
        .getCount(),
      this.getRecentlyCreatedWorkspaces(),
      this.getWorkspacesWithMostTasks(),
      this.getWorkspacesWithMostMembers(),
    ]);

    return {
      total: totalWorkspaces,
      recentlyCreated: recentlyCreatedWorkspaces,
      withMostTasks: workspacesWithMostTasks,
      withMostMembers: workspacesWithMostMembers,
    };
  }

  private async getTasksByStatus() {
    const statusCounts = await this.taskRepository
      .createQueryBuilder('task')
      .select('task.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('task.deleted_at IS NULL')
      .groupBy('task.status')
      .getRawMany<{ status: string; count: string }>();

    return statusCounts.reduce(
      (
        acc: Record<string, number>,
        item: { status: string; count: string },
      ) => {
        acc[item.status] = parseInt(item.count);
        return acc;
      },
      {} as Record<string, number>,
    );
  }

  private async getTasksByPriority() {
    const priorityCounts = await this.taskRepository
      .createQueryBuilder('task')
      .select('task.priority', 'priority')
      .addSelect('COUNT(*)', 'count')
      .where('task.deleted_at IS NULL')
      .groupBy('task.priority')
      .getRawMany<{ priority: string; count: string }>();

    return priorityCounts.reduce(
      (
        acc: Record<string, number>,
        item: { priority: string; count: string },
      ) => {
        acc[item.priority] = parseInt(item.count);
        return acc;
      },
      {} as Record<string, number>,
    );
  }

  private async getRecentlyCreatedTasks() {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return this.taskRepository
      .createQueryBuilder('task')
      .where('task.deleted_at IS NULL')
      .andWhere('task.created_at >= :date', { date: sevenDaysAgo })
      .getCount();
  }

  private async getRecentlyCompletedTasks() {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return this.taskRepository
      .createQueryBuilder('task')
      .where('task.deleted_at IS NULL')
      .andWhere('task.status = :status', { status: TaskStatus.DONE })
      .andWhere('task.created_at >= :date', { date: sevenDaysAgo })
      .getCount();
  }

  private async getInvitationsByStatus() {
    const statusCounts = await this.invitationRepository
      .createQueryBuilder('invitation')
      .select('invitation.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('invitation.deleted_at IS NULL')
      .groupBy('invitation.status')
      .getRawMany<{ status: string; count: string }>();

    return statusCounts.reduce(
      (
        acc: Record<string, number>,
        item: { status: string; count: string },
      ) => {
        acc[item.status] = parseInt(item.count);
        return acc;
      },
      {} as Record<string, number>,
    );
  }

  private async getRecentlyCreatedInvitations() {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return this.invitationRepository
      .createQueryBuilder('invitation')
      .where('invitation.deleted_at IS NULL')
      .andWhere('invitation.created_at >= :date', { date: sevenDaysAgo })
      .getCount();
  }

  private async getRecentlyCreatedWorkspaces() {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return this.workspaceRepository
      .createQueryBuilder('workspace')
      .where('workspace.deleted_at IS NULL')
      .andWhere('workspace.created_at >= :date', { date: sevenDaysAgo })
      .getCount();
  }

  private async getWorkspacesWithMostTasks(): Promise<
    { id: string; name: string; taskCount: string }[]
  > {
    return this.workspaceRepository
      .createQueryBuilder('workspace')
      .leftJoin('workspace.tasks', 'task')
      .select('workspace.id', 'id')
      .addSelect('workspace.name', 'name')
      .addSelect('COUNT(task.id)', 'taskCount')
      .where('workspace.deleted_at IS NULL')
      .groupBy('workspace.id')
      .orderBy('"taskCount"', 'DESC')
      .limit(5)
      .getRawMany<{ id: string; name: string; taskCount: string }>();
  }

  private async getWorkspacesWithMostMembers(): Promise<
    { id: string; name: string; memberCount: string }[]
  > {
    return this.workspaceRepository
      .createQueryBuilder('workspace')
      .leftJoin('workspace.members', 'member')
      .select('workspace.id', 'id')
      .addSelect('workspace.name', 'name')
      .addSelect('COUNT(member.id)', 'memberCount')
      .where('workspace.deleted_at IS NULL')
      .groupBy('workspace.id')
      .orderBy('"memberCount"', 'DESC')
      .limit(5)
      .getRawMany<{ id: string; name: string; memberCount: string }>();
  }
}
