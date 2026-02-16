# Pagination System

This module provides standardized pagination for all API responses with a meta object.

## Response Format

All paginated endpoints return responses in this format:

```json
{
  "data": [
    // Array of items
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 150,
    "totalPages": 15,
    "hasNext": true,
    "hasPrev": false
  }
}
```

## Query Parameters

- `page` (optional): Page number (starts from 1, default: 1)
- `limit` (optional): Items per page (1-100, default: 10)
- `sortBy` (optional): Field to sort by (e.g., "created_at")
- `sortOrder` (optional): Sort order ("ASC" or "DESC", default: "DESC")
- `search` (optional): Search term for filtering

## Usage Example

### Service Method

```typescript
import { PaginationService, PaginationDto } from '../common';

async findAll(paginationDto: PaginationDto): Promise<PaginatedResponse<YourEntity>> {
  const query = this.repository.createQueryBuilder('entity');
  return await PaginationService.paginate(query, paginationDto);
}
```

### Controller Method

```typescript
@Get()
findAll(@Query() paginationDto: PaginationDto) {
  return this.service.findAll(paginationDto);
}
```

### API Call Examples

```http
GET /automations?page=1&limit=10&sortBy=created_at&sortOrder=DESC
GET /automations?page=2&limit=5&search=automation
GET /automations?limit=20&sortBy=name&sortOrder=ASC
```

## Implementation Steps

1. **Import PaginationService** in your service
2. **Update findAll method** to use pagination
3. **Import PaginationDto** in your controller  
4. **Update controller method** to accept query parameters
5. **Import CommonModule** in your module

## Features

- ✅ Automatic total count calculation
- ✅ Search functionality (ILIKE on name field)
- ✅ Sorting on any field
- ✅ Type-safe pagination
- ✅ Swagger documentation
- ✅ Input validation
- ✅ Consistent response format across all APIs
