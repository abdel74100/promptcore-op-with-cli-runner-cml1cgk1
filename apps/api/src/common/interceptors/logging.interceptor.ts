import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { FastifyRequest } from 'fastify';

/**
 * Logging Interceptor
 * 
 * Logs incoming requests and outgoing responses with timing information
 * Useful for monitoring and debugging
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const { method, url, headers, ip } = request;
    const userAgent = headers['user-agent'] || 'Unknown';
    const userId = (request as any).user?.id;
    const requestId = request.id || headers['x-request-id'];

    const startTime = Date.now();

    // Log incoming request
    this.logger.log(
      `→ ${method} ${url} - User: ${userId || 'Anonymous'} - IP: ${ip} - RequestId: ${requestId}`,
    );

    return next.handle().pipe(
      tap({
        next: (data) => {
          const responseTime = Date.now() - startTime;
          const response = context.switchToHttp().getResponse();
          const statusCode = response.statusCode || 200;

          this.logger.log(
            `← ${method} ${url} - ${statusCode} - ${responseTime}ms - RequestId: ${requestId}`,
          );

          // Log slow requests (>1000ms)
          if (responseTime > 1000) {
            this.logger.warn(
              `Slow request detected: ${method} ${url} took ${responseTime}ms`,
            );
          }
        },
        error: (error) => {
          const responseTime = Date.now() - startTime;
          
          this.logger.error(
            `← ${method} ${url} - Error - ${responseTime}ms - RequestId: ${requestId}`,
            {
              error: error.message,
              stack: error.stack,
              userId,
              ip,
              userAgent,
            },
          );
        },
      }),
    );
  }
}
