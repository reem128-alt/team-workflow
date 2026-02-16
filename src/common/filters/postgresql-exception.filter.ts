import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

@Catch(QueryFailedError)
export class PostgreSqlExceptionFilter implements ExceptionFilter {
  catch(exception: QueryFailedError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let details: string | undefined;

    if (
      'driverError' in exception &&
      typeof exception.driverError === 'object' &&
      exception.driverError !== null &&
      'code' in exception.driverError
    ) {
      const code =
        typeof exception.driverError.code === 'string'
          ? exception.driverError.code
          : '';

      // Invalid UUID format
      if (code === '22P02') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Invalid UUID format';
      }

      // Foreign key constraint violation
      if (code === '23503') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Foreign key constraint violation';

        const constraintName =
          'constraint' in exception.driverError &&
          typeof exception.driverError.constraint === 'string'
            ? exception.driverError.constraint
            : '';

        // Provide helpful messages based on constraint
        if (constraintName.includes('plan')) {
          details =
            'The plan ID does not exist. Please create a plan first or use a valid plan ID.';
        } else if (constraintName.includes('workspace')) {
          details =
            'The workspace ID does not exist. Please create a workspace first or use a valid workspace ID.';
        } else if (constraintName.includes('board')) {
          details =
            'The board ID does not exist. Please create a board first or use a valid board ID.';
        } else if (constraintName.includes('task')) {
          details = 'The task ID does not exist. Please use a valid task ID.';
        } else if (constraintName.includes('user')) {
          details = 'The user ID does not exist. Please use a valid user ID.';
        } else if (constraintName.includes('role')) {
          details = 'The role ID does not exist. Please use a valid role ID.';
        } else if (constraintName.includes('automation')) {
          details =
            'The automation ID does not exist. Please use a valid automation ID.';
        } else {
          details =
            'A referenced ID does not exist. Please check that all IDs are valid.';
        }
      }

      // Unique constraint violation
      if (code === '23505') {
        status = HttpStatus.CONFLICT;
        message = 'Duplicate entry';
        details = 'A record with this value already exists.';
      }
    }

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message,
      ...(details && { details }),
    });
  }
}
