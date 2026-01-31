import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UserRole } from '@prisma/client';

/**
 * Guard to ensure the user is the owner of the vendor resource or an admin
 */
@Injectable()
export class VendorOwnerGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const vendorId = request.params.id || request.params.vendorId;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Admins can access all vendors
    if (user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN) {
      return true;
    }

    // Check if user is the vendor owner
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
      select: { userId: true },
    });

    if (!vendor) {
      throw new ForbiddenException('Vendor not found');
    }

    if (vendor.userId !== user.id) {
      throw new ForbiddenException('You do not have permission to access this vendor');
    }

    return true;
  }
}
