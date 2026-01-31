import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';

/**
 * Guard to check if user has required permissions
 * Works with @Permissions() decorator
 * 
 * @example
 * @UseGuards(JwtAuthGuard, PermissionsGuard)
 * @Permissions('products.create', 'products.update')
 * @Post()
 * async createProduct() { ... }
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // Check if user has the required permissions
    // This can be extended to check against a permissions table in the database
    const hasPermission = this.checkPermissions(user, requiredPermissions);

    if (!hasPermission) {
      throw new ForbiddenException(
        `Missing required permissions: ${requiredPermissions.join(', ')}`
      );
    }

    return true;
  }

  private checkPermissions(user: any, requiredPermissions: string[]): boolean {
    // In a real application, you would check against user.permissions
    // For now, we'll implement basic role-based permissions
    
    // Super admins have all permissions
    if (user.role === 'SUPER_ADMIN') {
      return true;
    }

    // Map roles to their allowed permissions
    const rolePermissions: Record<string, string[]> = {
      ADMIN: [
        'users.*',
        'vendors.*',
        'products.*',
        'orders.*',
        'categories.*',
        'reviews.*',
        'analytics.*',
      ],
      VENDOR: [
        'products.create',
        'products.update',
        'products.delete',
        'products.view',
        'orders.view',
        'orders.update',
        'analytics.view',
      ],
      CUSTOMER: [
        'orders.view',
        'orders.create',
        'reviews.create',
        'reviews.update',
        'reviews.delete',
      ],
    };

    const userPermissions = rolePermissions[user.role] || [];

    // Check if user has all required permissions
    return requiredPermissions.every(permission => 
      this.hasPermission(userPermissions, permission)
    );
  }

  private hasPermission(userPermissions: string[], requiredPermission: string): boolean {
    // Check for exact match
    if (userPermissions.includes(requiredPermission)) {
      return true;
    }

    // Check for wildcard permissions (e.g., "products.*" matches "products.create")
    const [resource, action] = requiredPermission.split('.');
    const wildcardPermission = `${resource}.*`;
    
    if (userPermissions.includes(wildcardPermission)) {
      return true;
    }

    // Check for super wildcard
    if (userPermissions.includes('*') || userPermissions.includes('*.*')) {
      return true;
    }

    return false;
  }
}
