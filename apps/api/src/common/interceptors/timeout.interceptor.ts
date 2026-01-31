import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  RequestTimeoutException,
  Logger,
} from '@nestjs/common';
import { Observable, throwError, TimeoutError } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';

/**
 * Timeout Interceptor
 * 
 * Automatically times out requests that take too long
 * Prevents resource exhaustion from long-running operations
 */
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  private readonly logger = new Logger(TimeoutInterceptor.name);
  private readonly defaultTimeout: number;

  constructor(timeoutMs: number = 30000) {
    this.defaultTimeout = timeoutMs;
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url } = request;

    return next.handle().pipe(
      timeout(this.defaultTimeout),
      catchError((err) => {
        if (err instanceof TimeoutError) {
          this.logger.warn(
            `Request timeout: ${method} ${url} exceeded ${this.defaultTimeout}ms`,
          );
          
          return throwError(
            () =>
              new RequestTimeoutException(
                `Request exceeded maximum timeout of ${this.defaultTimeout}ms`,
              ),
          );
        }
        return throwError(() => err);
      }),
    );
  }
}
