import {
  Injectable,
  CanActivate,
  ExecutionContext,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

/**
 * Guard that acts as an error boundary
 * Catches and handles errors in guards
 */
@Injectable()
export class ErrorBoundaryGuard implements CanActivate {
  private readonly logger = new Logger(ErrorBoundaryGuard.name);

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    try {
      return this.validateRequest(context);
    } catch (error) {
      this.logger.error('Error in guard execution', error);
      throw new HttpException(
        'Authorization check failed',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  private validateRequest(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    
    // Basic validation
    if (!request) {
      throw new HttpException('Invalid request', HttpStatus.BAD_REQUEST);
    }

    return true;
  }
}
