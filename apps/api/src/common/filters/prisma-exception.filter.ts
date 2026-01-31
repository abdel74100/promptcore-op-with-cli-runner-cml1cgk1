import {
  ArgumentsHost,
  Catch,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { FastifyReply } from 'fastify';
import { Prisma } from '@ecommerce/database';

/**
 * Prisma Exception Filter
 * 
 * Handles Prisma-specific errors and converts them to user-friendly HTTP responses
 * This filter catches database errors before they reach the generic HTTP exception filter
 */
@Catch(
  Prisma.PrismaClientKnownRequestError,
  Prisma.PrismaClientUnknownRequestError,
  Prisma.PrismaClientValidationError,
  Prisma.PrismaClientInitializationError,
)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'An unexpected database error occurred';
    let errorCode = 'DATABASE_ERROR';
    let details: any = undefined;

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      ({ status, message, errorCode, details } = this.handleKnownRequestError(exception));
    } else if (exception instanceof Prisma.PrismaClientUnknownRequestError) {
      ({ status, message, errorCode } = this.handleUnknownRequestError(exception));
    } else if (exception instanceof Prisma.PrismaClientValidationError) {
      ({ status, message, errorCode, details } = this.handleValidationError(exception));
    } else if (exception instanceof Prisma.PrismaClientInitializationError) {
      ({ status, message, errorCode } = this.handleInitializationError(exception));
    }

    // Log the error with full details
    this.logger.error(
      `Prisma error [${errorCode}]: ${message}`,
      {
        code: errorCode,
        method: request.method,
        url: request.url,
        error: exception.message,
        meta: exception.meta,
      },
    );

    const errorResponse = {
      statusCode: status,
      errorCode,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      ...(details && { details }),
      ...(process.env.NODE_ENV !== 'production' && {
        debug: {
          clientVersion: exception.clientVersion,
          meta: exception.meta,
        },
      }),
    };

    response.status(status).send(errorResponse);
  }

  private handleKnownRequestError(exception: Prisma.PrismaClientKnownRequestError) {
    let status = HttpStatus.BAD_REQUEST;
    let message = 'Database operation failed';
    let errorCode = 'DATABASE_ERROR';
    let details: any = undefined;

    switch (exception.code) {
      case 'P2000':
        message = 'The provided value is too long for the column';
        errorCode = 'VALUE_TOO_LONG';
        details = { target: exception.meta?.column_name };
        break;

      case 'P2001':
        message = 'The record does not exist';
        status = HttpStatus.NOT_FOUND;
        errorCode = 'RECORD_NOT_FOUND';
        details = { target: exception.meta?.model_name };
        break;

      case 'P2002':
        message = 'A record with this value already exists';
        status = HttpStatus.CONFLICT;
        errorCode = 'UNIQUE_CONSTRAINT_VIOLATION';
        details = {
          fields: exception.meta?.target,
          constraint: 'unique',
        };
        break;

      case 'P2003':
        message = 'Foreign key constraint failed';
        status = HttpStatus.BAD_REQUEST;
        errorCode = 'FOREIGN_KEY_CONSTRAINT_VIOLATION';
        details = { field: exception.meta?.field_name };
        break;

      case 'P2004':
        message = 'A constraint failed on the database';
        errorCode = 'CONSTRAINT_VIOLATION';
        break;

      case 'P2005':
        message = 'Invalid value for the field type';
        errorCode = 'INVALID_FIELD_VALUE';
        details = { field: exception.meta?.field_name };
        break;

      case 'P2006':
        message = 'The provided value is not valid';
        errorCode = 'INVALID_VALUE';
        details = { field: exception.meta?.field_name };
        break;

      case 'P2007':
        message = 'Data validation error';
        errorCode = 'DATA_VALIDATION_ERROR';
        break;

      case 'P2008':
        message = 'Failed to parse the query';
        errorCode = 'QUERY_PARSE_ERROR';
        break;

      case 'P2009':
        message = 'Failed to validate the query';
        errorCode = 'QUERY_VALIDATION_ERROR';
        break;

      case 'P2010':
        message = 'Raw query failed';
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        errorCode = 'RAW_QUERY_ERROR';
        break;

      case 'P2011':
        message = 'Null constraint violation';
        errorCode = 'NULL_CONSTRAINT_VIOLATION';
        details = { field: exception.meta?.constraint };
        break;

      case 'P2012':
        message = 'Missing a required value';
        errorCode = 'MISSING_REQUIRED_VALUE';
        details = { field: exception.meta?.path };
        break;

      case 'P2013':
        message = 'Missing the required argument';
        errorCode = 'MISSING_REQUIRED_ARGUMENT';
        details = { argument: exception.meta?.argument_name };
        break;

      case 'P2014':
        message = 'The change would violate a relation constraint';
        errorCode = 'RELATION_VIOLATION';
        details = { relation: exception.meta?.relation_name };
        break;

      case 'P2015':
        message = 'A related record could not be found';
        status = HttpStatus.NOT_FOUND;
        errorCode = 'RELATED_RECORD_NOT_FOUND';
        details = { relation: exception.meta?.relation_name };
        break;

      case 'P2016':
        message = 'Query interpretation error';
        errorCode = 'QUERY_INTERPRETATION_ERROR';
        break;

      case 'P2017':
        message = 'The records are not connected';
        errorCode = 'RECORDS_NOT_CONNECTED';
        details = { relation: exception.meta?.relation_name };
        break;

      case 'P2018':
        message = 'Required connected records were not found';
        status = HttpStatus.NOT_FOUND;
        errorCode = 'REQUIRED_CONNECTED_RECORDS_NOT_FOUND';
        break;

      case 'P2019':
        message = 'Input error';
        errorCode = 'INPUT_ERROR';
        break;

      case 'P2020':
        message = 'Value out of range for the type';
        errorCode = 'VALUE_OUT_OF_RANGE';
        details = { field: exception.meta?.field_name };
        break;

      case 'P2021':
        message = 'The table does not exist in the database';
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        errorCode = 'TABLE_NOT_FOUND';
        details = { table: exception.meta?.table };
        break;

      case 'P2022':
        message = 'The column does not exist in the database';
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        errorCode = 'COLUMN_NOT_FOUND';
        details = { column: exception.meta?.column };
        break;

      case 'P2023':
        message = 'Inconsistent column data';
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        errorCode = 'INCONSISTENT_COLUMN_DATA';
        break;

      case 'P2024':
        message = 'Timed out while fetching data from the database';
        status = HttpStatus.REQUEST_TIMEOUT;
        errorCode = 'DATABASE_TIMEOUT';
        break;

      case 'P2025':
        message = 'Record not found for the operation';
        status = HttpStatus.NOT_FOUND;
        errorCode = 'OPERATION_RECORD_NOT_FOUND';
        details = { cause: exception.meta?.cause };
        break;

      case 'P2026':
        message = 'Database query error';
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        errorCode = 'DATABASE_QUERY_ERROR';
        break;

      case 'P2027':
        message = 'Multiple database errors occurred during query execution';
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        errorCode = 'MULTIPLE_DATABASE_ERRORS';
        break;

      case 'P2028':
        message = 'Transaction API error';
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        errorCode = 'TRANSACTION_API_ERROR';
        break;

      case 'P2030':
        message = 'Cannot find a fulltext index to use for the search';
        errorCode = 'FULLTEXT_INDEX_NOT_FOUND';
        break;

      case 'P2033':
        message = 'A number used in the query is out of supported range';
        errorCode = 'NUMBER_OUT_OF_RANGE';
        break;

      case 'P2034':
        message = 'Transaction failed due to a write conflict';
        status = HttpStatus.CONFLICT;
        errorCode = 'WRITE_CONFLICT';
        break;

      default:
        message = 'A database error occurred';
        errorCode = `PRISMA_${exception.code}`;
        details = { code: exception.code };
    }

    return { status, message, errorCode, details };
  }

  private handleUnknownRequestError(exception: Prisma.PrismaClientUnknownRequestError) {
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'An unknown database error occurred',
      errorCode: 'UNKNOWN_DATABASE_ERROR',
    };
  }

  private handleValidationError(exception: Prisma.PrismaClientValidationError) {
    // Extract meaningful information from validation error
    const errorMessage = exception.message;
    let fieldInfo = undefined;

    // Try to extract field information from error message
    const fieldMatch = errorMessage.match(/Argument `(\w+)`/);
    if (fieldMatch) {
      fieldInfo = { argument: fieldMatch[1] };
    }

    return {
      status: HttpStatus.BAD_REQUEST,
      message: 'Invalid data provided to database operation',
      errorCode: 'DATABASE_VALIDATION_ERROR',
      details: fieldInfo,
    };
  }

  private handleInitializationError(exception: Prisma.PrismaClientInitializationError) {
    this.logger.error(
      'Database initialization error - check database connection and configuration',
      exception.stack,
    );

    return {
      status: HttpStatus.SERVICE_UNAVAILABLE,
      message: 'Database service is currently unavailable',
      errorCode: 'DATABASE_UNAVAILABLE',
    };
  }
}
