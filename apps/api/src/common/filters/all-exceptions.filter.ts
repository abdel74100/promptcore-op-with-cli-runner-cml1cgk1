import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { FastifyReply, FastifyRequest } from 'fastify';
import {
  BaseBusinessException,
  ResourceNotFoundException,
  BusinessValidationException,
  UnauthorizedAccessException,
  ForbiddenAccessException,
  ConflictException,
  RateLimitException,
  ServiceUnavailableException,
  BaseException,
} from '../exceptions';
import { Prisma } from '@ecommerce/database';

/**
 * Global Exception Filter
 * 
 * Catches all exceptions and provides consistent error response format
 * This is the final catch-all filter that handles any exception not caught by more specific filters
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    const errorResponse = this.buildErrorResponse(exception, request);

    // Add security headers to error responses
    response.header('X-Content-Type-Options', 'nosniff');
    response.header('X-Frame-Options', 'DENY');
    response.header('X-XSS-Protection', '1; mode=block');

    // Log errors based on severity
    if (errorResponse.statusCode >= 500) {
      this.logger.error(
        `${request.method} ${request.url} - ${errorResponse.statusCode}`,
        {
          error: errorResponse,
          stack: exception instanceof Error ? exception.stack : undefined,
          user: (request as any).user?.id,
          ip: request.ip,
          userAgent: request.headers['user-agent'],
          requestId: errorResponse.requestId,
        },
      );
    } else if (errorResponse.statusCode >= 400) {
      this.logger.warn(
        `${request.method} ${request.url} - ${errorResponse.statusCode}`,
        {
          error: errorResponse.message,
          user: (request as any).user?.id,
          requestId: errorResponse.requestId,
        },
      );
    }

    response.status(errorResponse.statusCode).send(errorResponse);
  }

  private buildErrorResponse(exception: unknown, request: FastifyRequest) {
    const timestamp = new Date().toISOString();
    const path = request.url;
    const method = request.method;
    const requestId = request.id || (request.headers['x-request-id'] as string);

    // Handle Prisma errors
    if (this.isPrismaError(exception)) {
      return this.handlePrismaError(exception, { timestamp, path, method, requestId });
    }

    // Handle custom business exceptions
    if (exception instanceof BaseBusinessException) {
      return {
        statusCode: exception.statusCode,
        errorCode: exception.errorCode,
        message: exception.message,
        timestamp,
        path,
        method,
        requestId,
        ...(exception.details && { details: exception.details }),
        ...(exception.metadata && { metadata: exception.metadata }),
      };
    }

    // Handle base exceptions
    if (exception instanceof BaseException) {
      return {
        statusCode: exception.getStatus(),
        errorCode: exception.errorCode,
        message: exception.message,
        timestamp,
        path,
        method,
        requestId,
        ...(exception.details && { details: exception.details }),
      };
    }

    // Handle standard NestJS HTTP exceptions
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      let message: string | string[];
      let errorCode: string;
      let errors: any = undefined;
      let details: any = undefined;

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        errorCode = this.getErrorCodeFromStatus(status);
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || 'An error occurred';
        errorCode = responseObj.errorCode || responseObj.error || this.getErrorCodeFromStatus(status);
        errors = responseObj.errors;
        details = responseObj.details || responseObj.metadata;
      } else {
        message = 'An error occurred';
        errorCode = this.getErrorCodeFromStatus(status);
      }

      return {
        statusCode: status,
        errorCode,
        message: Array.isArray(message) ? message : [message],
        timestamp,
        path,
        method,
        requestId,
        ...(errors && { errors }),
        ...(details && { details }),
      };
    }

    // Handle standard JavaScript errors
    if (exception instanceof Error) {
      return this.handleStandardError(exception, { timestamp, path, method, requestId });
    }

    // Handle unknown error types
    this.logger.error('Unknown exception type', exception);

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'UNKNOWN_ERROR',
      message: 'An unexpected error occurred',
      timestamp,
      path,
      method,
      requestId,
      ...(process.env.NODE_ENV !== 'production' && {
        debug: {
          exception: String(exception),
        },
      }),
    };
  }

  private handleStandardError(
    exception: Error,
    context: { timestamp: string; path: string; method: string; requestId: string },
  ) {
    // Check for specific error types
    if (exception.name === 'ValidationError') {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'VALIDATION_ERROR',
        message: exception.message,
        ...context,
      };
    }

    if (exception.name === 'UnauthorizedError' || exception.name === 'JsonWebTokenError') {
      return {
        statusCode: HttpStatus.UNAUTHORIZED,
        errorCode: 'UNAUTHORIZED',
        message: exception.message || 'Unauthorized access',
        ...context,
      };
    }

    if (exception.name === 'TokenExpiredError') {
      return {
        statusCode: HttpStatus.UNAUTHORIZED,
        errorCode: 'TOKEN_EXPIRED',
        message: 'Authentication token has expired',
        ...context,
      };
    }

    if (exception.name === 'ForbiddenError') {
      return {
        statusCode: HttpStatus.FORBIDDEN,
        errorCode: 'FORBIDDEN',
        message: exception.message || 'Access forbidden',
        ...context,
      };
    }

    if (exception.name === 'PayloadTooLargeError') {
      return {
        statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
        errorCode: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload is too large',
        ...context,
      };
    }

    if (exception.name === 'NotFoundError') {
      return {
        statusCode: HttpStatus.NOT_FOUND,
        errorCode: 'NOT_FOUND',
        message: exception.message || 'Resource not found',
        ...context,
      };
    }

    // Generic error
    this.logger.error(
      `Unhandled error: ${exception.message}`,
      exception.stack,
    );

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'production' 
        ? 'An unexpected error occurred' 
        : exception.message,
      ...context,
      ...(process.env.NODE_ENV !== 'production' && {
        debug: {
          type: exception.name,
          stack: exception.stack,
        },
      }),
    };
  }

  private isPrismaError(exception: unknown): boolean {
    return (
      exception instanceof Prisma.PrismaClientKnownRequestError ||
      exception instanceof Prisma.PrismaClientUnknownRequestError ||
      exception instanceof Prisma.PrismaClientValidationError ||
      exception instanceof Prisma.PrismaClientInitializationError
    );
  }

  private handlePrismaError(
    exception: any,
    context: { timestamp: string; path: string; method: string; requestId: string },
  ) {
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'An unexpected database error occurred';
    let errorCode = 'DATABASE_ERROR';
    let details: any = undefined;

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002':
          status = HttpStatus.CONFLICT;
          errorCode = 'UNIQUE_CONSTRAINT_VIOLATION';
          message = 'A record with this value already exists';
          details = { fields: exception.meta?.target };
          break;

        case 'P2025':
          status = HttpStatus.NOT_FOUND;
          errorCode = 'RECORD_NOT_FOUND';
          message = 'The requested record was not found';
          details = { cause: exception.meta?.cause };
          break;

        case 'P2003':
          status = HttpStatus.BAD_REQUEST;
          errorCode = 'FOREIGN_KEY_CONSTRAINT';
          message = 'Foreign key constraint failed';
          details = { field: exception.meta?.field_name };
          break;

        case 'P2024':
          status = HttpStatus.REQUEST_TIMEOUT;
          errorCode = 'DATABASE_TIMEOUT';
          message = 'Database operation timed out';
          break;

        default:
          this.logger.error(`Prisma error [${exception.code}]: ${exception.message}`);
          message = process.env.NODE_ENV === 'production' 
            ? 'Database operation failed' 
            : exception.message;
      }
    } else if (exception instanceof Prisma.PrismaClientValidationError) {
      status = HttpStatus.BAD_REQUEST;
      errorCode = 'DATABASE_VALIDATION_ERROR';
      message = 'Invalid data provided for database operation';
    } else if (exception instanceof Prisma.PrismaClientInitializationError) {
      status = HttpStatus.SERVICE_UNAVAILABLE;
      errorCode = 'DATABASE_CONNECTION_ERROR';
      message = 'Unable to connect to database';
    }

    return {
      statusCode: status,
      errorCode,
      message,
      ...context,
      ...(details && { details }),
      ...(process.env.NODE_ENV !== 'production' && {
        debug: {
          code: (exception as any).code,
          meta: (exception as any).meta,
        },
      }),
    };
  }

  private getErrorCodeFromStatus(status: number): string {
    const statusMap: Record<number, string> = {
      [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
      [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
      [HttpStatus.PAYMENT_REQUIRED]: 'PAYMENT_REQUIRED',
      [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
      [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
      [HttpStatus.METHOD_NOT_ALLOWED]: 'METHOD_NOT_ALLOWED',
      [HttpStatus.NOT_ACCEPTABLE]: 'NOT_ACCEPTABLE',
      [HttpStatus.REQUEST_TIMEOUT]: 'REQUEST_TIMEOUT',
      [HttpStatus.CONFLICT]: 'CONFLICT',
      [HttpStatus.GONE]: 'GONE',
      [HttpStatus.PAYLOAD_TOO_LARGE]: 'PAYLOAD_TOO_LARGE',
      [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
      [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
      [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_SERVER_ERROR',
      [HttpStatus.NOT_IMPLEMENTED]: 'NOT_IMPLEMENTED',
      [HttpStatus.BAD_GATEWAY]: 'BAD_GATEWAY',
      [HttpStatus.SERVICE_UNAVAILABLE]: 'SERVICE_UNAVAILABLE',
      [HttpStatus.GATEWAY_TIMEOUT]: 'GATEWAY_TIMEOUT',
    };

    return statusMap[status] || 'UNKNOWN_ERROR';
  }
}
