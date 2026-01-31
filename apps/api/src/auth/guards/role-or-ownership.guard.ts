import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { ROLES_KEY } from './roles.guard';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Guard that allows access if user has required role OR owns the resource
 * Useful for endpoints where admins can access any resource but users can only access their own
 * 
 * @example
 * @UseGuards(JwtAuthGuard, RoleOrOwnershipGuard)
 * @Roles(UserRole.ADMIN) // Admins can access any order
 * @Get('orders/:id')
 * async getOrder(@Param('id') id: string, @CurrentUser('id') userId: string) {
 *   return this.ordersService.findOne(id);
 * }
 */
@Injectable()
export class RoleOrOwnershipGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // If no roles specified, check ownership only
    if (!requiredRoles || requiredRoles.length === 0) {
      return this.checkOwnership(request, user.id);
    }

    // If user has one of the required roles, allow access
    const hasRole = requiredRoles.some((role) => user.role === role);
    if (hasRole) {
      return true;
    }

    // Otherwise, check ownership
    return this.checkOwnership(request, user.id);
  }

  private async checkOwnership(request: any, userId: string): Promise<boolean> {
    const resourceId = request.params.id;
    
    if (!resourceId) {
      throw new ForbiddenException('Resource ID not provided');
    }

    // Determine resource type from URL path
    const path = request.url.split('?')[0];
    
    try {
      if (path.includes('/orders/')) {
        const order = await this.prisma.order.findUnique({
          where: { id: resourceId },
          select: { userId: true },
        });
        
        if (!order) {
          throw new ForbiddenException('Order not found');
        }
        
        if (order.userId !== userId) {
          throw new ForbiddenException('You can only access your own orders');
        }
        
        return true;
      }
      
      if (path.includes('/addresses/')) {
        const address = await this.prisma.address.findUnique({
          where: { id: resourceId },
          select: { userId: true },
        });
        
        if (!address) {
          throw new ForbiddenException('Address not found');
        }
        
        if (address.userId !== userId) {
          throw new ForbiddenException('You can only access your own addresses');
        }
        
        return true;
      }
      
      if (path.includes('/reviews/')) {
        const review = await this.prisma.review.findUnique({
          where: { id: resourceId },
          select: { userId: true },
        });
        
        if (!review) {
          throw new ForbiddenException('Review not found');
        }
        
        if (review.userId !== userId) {
          throw new ForbiddenException('You can only modify your own reviews');
        }
        
        return true;
      }

      if (path.includes('/products/')) {
        const product = await this.prisma.product.findUnique({
          where: { id: resourceId },
          select: { 
            vendor: {
              select: { userId: true }
            }
          },
        });
        
        if (!product) {
          throw new ForbiddenException('Product not found');
        }
        
        if (product.vendor.userId !== userId) {
          throw new ForbiddenException('You can only modify your own products');
        }
        
        return true;
      }
      
      // Default: deny access if resource type not recognized
      throw new ForbiddenException('Cannot verify ownership for this resource type');
      
    } catch (error) {
      if (error instanceof ForbiddenException) {
        throw error;
      }
      throw new ForbiddenException('Error verifying resource ownership');
    }
  }
}
