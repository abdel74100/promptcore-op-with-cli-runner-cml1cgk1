import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { FastifyReply, FastifyRequest } from 'fastify';

/**
 * Validation Exception Filter
 * 
 * Specifically handles validation errors from class-validator
 * Formats validation errors in a consistent, user-friendly format
 */
@Catch(BadRequestException)
export class ValidationExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ValidationExceptionFilter.name);

  catch(exception: BadRequestException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();
    const status = exception.getStatus();

    const exceptionResponse = exception.getResponse() as any;
    const requestId = request.id || (request.headers['x-request-id'] as string);

    // Check if this is a validation error
    const isValidationError = 
      Array.isArray(exceptionResponse.message) ||
      exceptionResponse.error === 'Bad Request';

    if (isValidationError) {
      const validationErrors = Array.isArray(exceptionResponse.message)
        ? exceptionResponse.message
        : [exceptionResponse.message];

      const formattedErrors = this.formatValidationErrors(validationErrors);

      this.logger.warn(
        `Validation failed: ${request.method} ${request.url}`,
        {
          errors: formattedErrors,
          requestId,
        },
      );

      response.status(status).send({
        statusCode: status,
        errorCode: 'VALIDATION_ERROR',
        message: 'Validation failed',
        timestamp: new Date().toISOString(),
        path: request.url,
        method: request.method,
        requestId,
        errors: formattedErrors,
      });
    } else {
      // Not a validation error, pass to generic handler
      response.status(status).send({
        statusCode: status,
        errorCode: 'BAD_REQUEST',
        message: exceptionResponse.message || 'Bad request',
        timestamp: new Date().toISOString(),
        path: request.url,
        method: request.method,
        requestId,
      });
    }
  }

  private formatValidationErrors(errors: any[]): any[] {
    return errors.map((error) => {
      if (typeof error === 'string') {
        return { message: error };
      }

      if (error.constraints) {
        return {
          field: error.property,
          errors: Object.values(error.constraints),
          value: error.value,
        };
      }

      return error;
    });
  }
}
