import { applyDecorators, Type } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiConflictResponse,
  ApiInternalServerErrorResponse,
  ApiTooManyRequestsResponse,
  ApiServiceUnavailableResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import {
  ErrorResponseDto,
  ValidationErrorResponseDto,
  NotFoundErrorResponseDto,
  UnauthorizedErrorResponseDto,
  ForbiddenErrorResponseDto,
  ConflictErrorResponseDto,
  InternalServerErrorResponseDto,
} from '../dto/error-response.dto';

/**
 * Decorator to add standard error responses to API endpoints
 */
export function ApiStandardErrorResponses() {
  return applyDecorators(
    ApiBadRequestResponse({
      description: 'Bad Request - Invalid input data',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'Unauthorized - Authentication required',
      type: UnauthorizedErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'Forbidden - Insufficient permissions',
      type: ForbiddenErrorResponseDto,
    }),
    ApiInternalServerErrorResponse({
      description: 'Internal Server Error - Unexpected error occurred',
      type: InternalServerErrorResponseDto,
    }),
  );
}

/**
 * Decorator for endpoints with validation
 */
export function ApiValidationErrorResponse() {
  return ApiBadRequestResponse({
    description: 'Validation Error - Input data failed validation',
    type: ValidationErrorResponseDto,
  });
}

/**
 * Decorator for endpoints that can return 404
 */
export function ApiNotFoundErrorResponse(resource: string = 'Resource') {
  return ApiNotFoundResponse({
    description: `${resource} not found`,
    type: NotFoundErrorResponseDto,
  });
}

/**
 * Decorator for endpoints that can return 409
 */
export function ApiConflictErrorResponse(message: string = 'Resource already exists') {
  return ApiConflictResponse({
    description: message,
    type: ConflictErrorResponseDto,
  });
}

/**
 * Decorator for authenticated endpoints
 */
export function ApiAuthErrorResponses() {
  return applyDecorators(
    ApiUnauthorizedResponse({
      description: 'Unauthorized - Invalid or missing authentication token',
      type: UnauthorizedErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'Forbidden - Insufficient permissions for this operation',
      type: ForbiddenErrorResponseDto,
    }),
  );
}

/**
 * Decorator for rate-limited endpoints
 */
export function ApiRateLimitErrorResponse() {
  return ApiTooManyRequestsResponse({
    description: 'Too Many Requests - Rate limit exceeded',
    type: ErrorResponseDto,
  });
}

/**
 * Decorator for endpoints that depend on external services
 */
export function ApiServiceUnavailableErrorResponse() {
  return ApiServiceUnavailableResponse({
    description: 'Service Unavailable - External service or database is unavailable',
    type: ErrorResponseDto,
  });
}

/**
 * Decorator for endpoints with complex business logic
 */
export function ApiUnprocessableEntityErrorResponse() {
  return ApiUnprocessableEntityResponse({
    description: 'Unprocessable Entity - Request cannot be processed',
    type: ErrorResponseDto,
  });
}

/**
 * Comprehensive error responses for CRUD operations
 */
export function ApiCrudErrorResponses(resourceName: string) {
  return applyDecorators(
    ApiValidationErrorResponse(),
    ApiNotFoundErrorResponse(resourceName),
    ApiUnauthorizedResponse({
      description: 'Unauthorized - Authentication required',
      type: UnauthorizedErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'Forbidden - Insufficient permissions',
      type: ForbiddenErrorResponseDto,
    }),
    ApiInternalServerErrorResponse({
      description: 'Internal Server Error',
      type: InternalServerErrorResponseDto,
    }),
  );
}
