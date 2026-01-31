import { ApiProperty } from '@nestjs/swagger';

/**
 * Standard error response DTO for API documentation
 */
export class ErrorResponseDto {
  @ApiProperty({
    description: 'HTTP status code',
    example: 400,
  })
  statusCode: number;

  @ApiProperty({
    description: 'Error code for client-side handling',
    example: 'VALIDATION_ERROR',
  })
  errorCode: string;

  @ApiProperty({
    description: 'Error message or array of messages',
    oneOf: [
      { type: 'string' },
      { type: 'array', items: { type: 'string' } },
    ],
    example: 'Validation failed',
  })
  message: string | string[];

  @ApiProperty({
    description: 'ISO timestamp of when the error occurred',
    example: '2024-01-01T12:00:00.000Z',
  })
  timestamp: string;

  @ApiProperty({
    description: 'Request path that generated the error',
    example: '/api/v1/users',
  })
  path: string;

  @ApiProperty({
    description: 'HTTP method used',
    example: 'POST',
  })
  method: string;

  @ApiProperty({
    description: 'Unique request identifier',
    example: 'req_123456789',
    required: false,
  })
  requestId?: string;

  @ApiProperty({
    description: 'Additional error details',
    required: false,
  })
  details?: any;

  @ApiProperty({
    description: 'Array of validation errors',
    required: false,
    type: 'array',
    items: {
      type: 'object',
      properties: {
        field: { type: 'string' },
        errors: { type: 'array', items: { type: 'string' } },
      },
    },
  })
  errors?: Array<{
    field: string;
    errors: string[];
  }>;

  @ApiProperty({
    description: 'Debug information (only in development)',
    required: false,
  })
  debug?: any;
}

/**
 * Validation error response DTO
 */
export class ValidationErrorResponseDto extends ErrorResponseDto {
  @ApiProperty({
    description: 'Array of field-level validation errors',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        field: { type: 'string', example: 'email' },
        errors: { 
          type: 'array', 
          items: { type: 'string' },
          example: ['email must be a valid email address'],
        },
        value: { type: 'string', example: 'invalid-email' },
      },
    },
  })
  errors: Array<{
    field: string;
    errors: string[];
    value?: any;
  }>;
}

/**
 * Not found error response DTO
 */
export class NotFoundErrorResponseDto extends ErrorResponseDto {
  @ApiProperty({
    example: 404,
  })
  statusCode: 404;

  @ApiProperty({
    example: 'RESOURCE_NOT_FOUND',
  })
  errorCode: 'RESOURCE_NOT_FOUND';

  @ApiProperty({
    description: 'Details about the resource that was not found',
    example: { resource: 'User', identifier: '123' },
  })
  details: {
    resource: string;
    identifier?: string | number;
  };
}

/**
 * Unauthorized error response DTO
 */
export class UnauthorizedErrorResponseDto extends ErrorResponseDto {
  @ApiProperty({
    example: 401,
  })
  statusCode: 401;

  @ApiProperty({
    example: 'UNAUTHORIZED',
  })
  errorCode: 'UNAUTHORIZED';

  @ApiProperty({
    example: 'Unauthorized access',
  })
  message: string;
}

/**
 * Forbidden error response DTO
 */
export class ForbiddenErrorResponseDto extends ErrorResponseDto {
  @ApiProperty({
    example: 403,
  })
  statusCode: 403;

  @ApiProperty({
    example: 'FORBIDDEN',
  })
  errorCode: 'FORBIDDEN';

  @ApiProperty({
    example: 'Access forbidden',
  })
  message: string;
}

/**
 * Conflict error response DTO
 */
export class ConflictErrorResponseDto extends ErrorResponseDto {
  @ApiProperty({
    example: 409,
  })
  statusCode: 409;

  @ApiProperty({
    example: 'CONFLICT',
  })
  errorCode: 'CONFLICT';

  @ApiProperty({
    description: 'Details about the conflict',
  })
  details: any;
}

/**
 * Internal server error response DTO
 */
export class InternalServerErrorResponseDto extends ErrorResponseDto {
  @ApiProperty({
    example: 500,
  })
  statusCode: 500;

  @ApiProperty({
    example: 'INTERNAL_SERVER_ERROR',
  })
  errorCode: 'INTERNAL_SERVER_ERROR';

  @ApiProperty({
    example: 'An unexpected error occurred',
  })
  message: string;
}
