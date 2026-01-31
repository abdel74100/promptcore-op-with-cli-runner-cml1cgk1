import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { FastifyRequest } from 'fastify';

/**
 * Interceptor for logging errors with request context
 */
@Injectable()
export class ErrorLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('ErrorLogger');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<FastifyRequest>();
    const { method, url, ip, headers } = request;
    const userAgent = headers['user-agent'] || 'Unknown';

    return next.handle().pipe(
      catchError((error) => {
        // Extract user ID if available
        const user = (request as any).user;
        const userId = user?.id || 'anonymous';

        // Build error context
        const errorContext = {
          timestamp: new Date().toISOString(),
          method,
          url,
          ip,
          userAgent,
          userId,
          errorName: error.name,
          errorMessage: error.message,
          statusCode: error.status || error.statusCode || 500,
        };

        // Log based on severity
        if (errorContext.statusCode >= 500) {
          this.logger.error(
            `Server Error: ${method} ${url} - ${error.message}`,
            error.stack,
            errorContext,
          );
        } else if (errorContext.statusCode >= 400) {
          this.logger.warn(
            `Client Error: ${method} ${url} - ${error.message}`,
            errorContext,
          );
        }

        // Re-throw the error to be handled by exception filters
        return throwError(() => error);
      }),
    );
  }
}
