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
      } else {
        // For other entities, try searching on name field
        query = query.where(`${alias}.name ILIKE :search`, {
          search: `%${search}%`,
        });
      }
    }

    // Apply sorting if provided
    if (sortBy) {
      const alias = query.alias;
      const orderField = sortBy.includes('.') ? sortBy : `${alias}.${sortBy}`;
      query = query.addOrderBy(orderField, sortOrder);
    }

    // Get total count
    const total = await query.getCount();

    // Get paginated data
    const data = await query.skip(skip).take(limit).getMany();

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
