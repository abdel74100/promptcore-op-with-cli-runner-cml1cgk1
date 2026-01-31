import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { FastifyRequest } from 'fastify';

/**
 * Request ID Decorator
 * 
 * Extracts the request ID from the current request
 * 
 * @example
 * ```typescript
 * @Get()
 * async getItems(@RequestId() requestId: string) {
 *   // Use requestId
 * }
 * ```
 */
export const RequestId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<FastifyRequest>();
    return request.id || (request.headers['x-request-id'] as string) || 'unknown';
  },
);

/**
 * Correlation ID Decorator
 * 
 * Extracts the correlation ID from the current request
 * This is useful for distributed tracing across multiple services
 * 
 * @example
 * ```typescript
 * @Get()
 * async getItems(@CorrelationId() correlationId: string) {
 *   // Use correlationId for distributed tracing
 * }
 * ```
 */
export const CorrelationId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<FastifyRequest>();
    return (
      (request.headers['x-correlation-id'] as string) ||
      request.id ||
      (request.headers['x-request-id'] as string) ||
      'unknown'
    );
  },
);

/**
 * User Agent Decorator
 * 
 * Extracts the user agent from the current request
 * 
 * @example
 * ```typescript
 * @Get()
 * async getItems(@UserAgent() userAgent: string) {
 *   // Use userAgent
 * }
 * ```
 */
export const UserAgent = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<FastifyRequest>();
    return (request.headers['user-agent'] as string) || 'Unknown';
  },
);

/**
 * Client IP Decorator
 * 
 * Extracts the client IP address from the current request
 * Takes into account proxy headers
 * 
 * @example
 * ```typescript
 * @Get()
 * async getItems(@ClientIp() ip: string) {
 *   // Use ip address
 * }
 * ```
 */
export const ClientIp = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<FastifyRequest>();
    return (
      (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      (request.headers['x-real-ip'] as string) ||
      request.ip ||
      'Unknown'
    );
  },
);
