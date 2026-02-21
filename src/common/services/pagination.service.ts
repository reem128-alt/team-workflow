import { Repository, SelectQueryBuilder } from 'typeorm';
import {
  PaginationDto,
  PaginationMeta,
  PaginatedResponse,
} from '../dto/pagination.dto';

export class PaginationService {
  static async paginate<T extends Record<string, any>>(
    repository: Repository<T> | SelectQueryBuilder<T>,
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<T>> {
    const {
      page = 1,
      limit = 10,
      sortBy,
      sortOrder = 'DESC',
      search,
    } = paginationDto;
    const skip = (page - 1) * limit;

    let query: SelectQueryBuilder<T>;

    if (repository instanceof Repository) {
      query = repository.createQueryBuilder('entity');
    } else {
      query = repository;
    }

    // Apply search if provided
    if (search) {
      // Get the alias from the query builder
      const alias = query.alias;

      // Check entity type and apply appropriate search
      if (alias === 'activityLog') {
        // For ActivityLog, search on entity_type or action (use actual column names)
        query = query.where(
          `("${alias}"."entity_type"::text ILIKE :search OR "${alias}"."action"::text ILIKE :search)`,
          {
            search: `%${search}%`,
          },
        );
      } else if (alias === 'invitation') {
        // For Invitation, search on email or message fields
        query = query.where(
          `("${alias}"."email" ILIKE :search OR "${alias}"."message" ILIKE :search)`,
          {
            search: `%${search}%`,
          },
        );
      } else if (alias === 'comment') {
        // For Comment, search on content field
        query = query.where(`"${alias}"."content" ILIKE :search`, {
          search: `%${search}%`,
        });
      } else if (alias === 'task') {
        // For Task, search on title field
        query = query.where(`"${alias}"."title" ILIKE :search`, {
          search: `%${search}%`,
        });
      } else {
        // For other entities, try searching on name field
        query = query.where(`${alias}.name ILIKE :search`, {
          search: `%${search}%`,
        });
      }
    }

    // Get total count before applying sorting to avoid issues
    const total = await query.getCount();

    // Apply sorting only if sortBy is explicitly provided
    // Skip default sorting to avoid TypeORM issues with complex joins
    if (sortBy) {
      const alias = query.alias;
      const orderField = sortBy.includes('.') ? sortBy : `${alias}.${sortBy}`;
      query = query.addOrderBy(orderField, sortOrder);
    }

    // Get paginated data - use getRawAndEntities to avoid ordering issues
    const result = await query.skip(skip).take(limit).getRawAndEntities();
    const data = result.entities;

    // Calculate pagination meta
    const totalPages = Math.ceil(total / limit);
    const meta: PaginationMeta = {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };

    return {
      data,
      meta,
    };
  }

  static createPaginationMeta(
    page: number,
    limit: number,
    total: number,
  ): PaginationMeta {
    const totalPages = Math.ceil(total / limit);
    return {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }
}
