import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Database-related exception
 */
export class DatabaseException extends HttpException {
  constructor(
    message: string = 'Database operation failed',
    public readonly originalError?: any,
  ) {
    super(
      {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message,
        errorCode: 'DATABASE_ERROR',
        timestamp: new Date().toISOString(),
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

/**
 * Record not found exception
 */
export class RecordNotFoundException extends HttpException {
  constructor(
    public readonly entity: string,
    public readonly identifier?: string,
  ) {
    const message = identifier
      ? `${entity} with identifier '${identifier}' not found`
      : `${entity} not found`;

    super(
      {
        statusCode: HttpStatus.NOT_FOUND,
        message,
        errorCode: 'RECORD_NOT_FOUND',
        entity,
        identifier,
        timestamp: new Date().toISOString(),
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

/**
 * Duplicate record exception
 */
export class DuplicateRecordException extends HttpException {
  constructor(
    public readonly entity: string,
    public readonly field: string,
    public readonly value: string,
  ) {
    super(
      {
        statusCode: HttpStatus.CONFLICT,
        message: `${entity} with ${field} '${value}' already exists`,
        errorCode: 'DUPLICATE_RECORD',
        entity,
        field,
        timestamp: new Date().toISOString(),
      },
      HttpStatus.CONFLICT,
    );
  }
}

/**
 * Foreign key constraint exception
 */
export class ForeignKeyConstraintException extends HttpException {
  constructor(
    public readonly entity: string,
    public readonly relatedEntity: string,
  ) {
    super(
      {
        statusCode: HttpStatus.BAD_REQUEST,
        message: `Cannot perform operation: ${entity} is referenced by ${relatedEntity}`,
        errorCode: 'FOREIGN_KEY_CONSTRAINT',
        entity,
        relatedEntity,
        timestamp: new Date().toISOString(),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/**
 * Database connection exception
 */
export class DatabaseConnectionException extends HttpException {
  constructor(message: string = 'Database connection failed') {
    super(
      {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        message,
        errorCode: 'DATABASE_CONNECTION_ERROR',
        timestamp: new Date().toISOString(),
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}
