import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';

export const RESOURCE_OWNERSHIP_KEY = 'resourceOwnership';

export interface ResourceOwnershipOptions {
  /**
   * The parameter name from the request (e.g., 'userId', 'id')
   */
  paramName: string;
  /**
   * The property path in the user object to compare (default: 'id')
   */
  userProperty?: string;
  /**
   * Whether admins can bypass the ownership check (default: true)
   */
  adminBypass?: boolean;
  /**
   * Additional roles that can bypass the ownership check
   */
  bypassRoles?: UserRole[];
}

/**
 * Guard to ensure a user can only access their own resources
 * Admins bypass this check by default
 * 
 * @example
 * @UseGuards(JwtAuthGuard, ResourceOwnershipGuard)
 * @RequireOwnership({ paramName: 'userId' })
 * @Get('users/:userId/profile')
 * async getUserProfile(@Param('userId') userId: string) {
 *   return this.usersService.getProfile(userId);
 * }
 */
@Injectable()
export class ResourceOwnershipGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const options = this.reflector.getAllAndOverride<ResourceOwnershipOptions>(
      RESOURCE_OWNERSHIP_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!options) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    const {
      paramName,
      userProperty = 'id',
      adminBypass = true,
      bypassRoles = [],
    } = options;

    // Check if user's role can bypass ownership check
    if (adminBypass && user.role === UserRole.ADMIN) {
      return true;
    }

    if (user.role === UserRole.SUPER_ADMIN) {
      return true;
    }

    if (bypassRoles.includes(user.role)) {
      return true;
    }

    // Get the resource identifier from request params, query, or body
    const resourceId = request.params?.[paramName] || 
                      request.query?.[paramName] || 
                      request.body?.[paramName];

    if (!resourceId) {
      throw new ForbiddenException(`Resource identifier '${paramName}' not found in request`);
    }

    // Get the user property value (supports nested properties like 'vendor.id')
    const userValue = this.getNestedProperty(user, userProperty);

    if (!userValue) {
      throw new ForbiddenException(`User property '${userProperty}' not found`);
    }

    // Compare the resource ID with the user property
    if (String(resourceId) !== String(userValue)) {
      throw new ForbiddenException('You do not have permission to access this resource');
    }

    return true;
  }

  private getNestedProperty(obj: any, path: string): any {
    return path.split('.').reduce((current, prop) => current?.[prop], obj);
  }
}
