import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { UserRole } from '@prisma/client';

/**
 * Guard to ensure the user has the VENDOR role
 * Use this guard on endpoints that should only be accessible to vendors
 */
@Injectable()
export class VendorGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    if (user.role !== UserRole.VENDOR) {
      throw new ForbiddenException('This endpoint is only accessible to vendors');
    }

    return true;
  }
}
