import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { UserRole } from '@prisma/client';

/**
 * Guard to ensure the user has either VENDOR or ADMIN role
 * Useful for endpoints that need to be accessible to both vendors and admins
 */
@Injectable()
export class VendorOrAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    if (user.role !== UserRole.VENDOR && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('This endpoint is only accessible to vendors and administrators');
    }

    return true;
  }
}
