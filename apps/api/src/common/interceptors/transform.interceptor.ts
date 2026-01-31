import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { FastifyReply } from 'fastify';

/**
 * Response structure
 */
export interface Response<T> {
  success: boolean;
  data: T;
  timestamp: string;
  path: string;
  method: string;
  requestId?: string;
}

/**
 * Transform Interceptor
 * 
 * Wraps all successful responses in a consistent format
 * Adds metadata like timestamp, path, and request ID
 */
@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, Response<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<Response<T>> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse<FastifyReply>();

    return next.handle().pipe(
      map((data) => {
        // Don't wrap if response is a stream or file
        if (data instanceof Buffer || response.hasHeader('content-type')) {
          const contentType = response.getHeader('content-type');
          if (
            typeof contentType === 'string' &&
            (contentType.includes('application/octet-stream') ||
              contentType.includes('image/') ||
              contentType.includes('video/') ||
              contentType.includes('audio/'))
          ) {
            return data;
          }
        }

        // Don't wrap health check responses
        if (request.url?.includes('/health')) {
          return data;
        }

        // Transform successful responses
        return {
          success: true,
          data,
          timestamp: new Date().toISOString(),
          path: request.url,
          method: request.method,
          requestId: request.id || request.headers['x-request-id'],
        };
      }),
    );
  }
}
