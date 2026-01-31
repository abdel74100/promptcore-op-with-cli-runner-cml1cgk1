import { SetMetadata } from '@nestjs/common';

/**
 * Define custom permissions for fine-grained access control
 * These can be used in addition to role-based checks
 */
export enum Permission {
  // Product permissions
  CREATE_PRODUCT = 'create:product',
  READ_PRODUCT = 'read:product',
  UPDATE_PRODUCT = 'update:product',
  DELETE_PRODUCT = 'delete:product',
  
  // Order permissions
  READ_ORDER = 'read:order',
  UPDATE_ORDER = 'update:order',
  CANCEL_ORDER = 'cancel:order',
  REFUND_ORDER = 'refund:order',
  
  // User permissions
  READ_USER = 'read:user',
  UPDATE_USER = 'update:user',
  DELETE_USER = 'delete:user',
  MANAGE_ROLES = 'manage:roles',
  
  // Vendor permissions
  APPROVE_VENDOR = 'approve:vendor',
  SUSPEND_VENDOR = 'suspend:vendor',
  VIEW_VENDOR_STATS = 'view:vendor-stats',
  
  // Category permissions
  MANAGE_CATEGORIES = 'manage:categories',
  
  // Review permissions
  MODERATE_REVIEWS = 'moderate:reviews',
  
  // Payout permissions
  PROCESS_PAYOUTS = 'process:payouts',
  VIEW_PAYOUTS = 'view:payouts',
}

export const PERMISSIONS_KEY = 'permissions';

/**
 * Decorator to require specific permissions on a route
 * Can be combined with @Roles() decorator
 * 
 * @example
 * @RequirePermissions(Permission.CREATE_PRODUCT, Permission.UPDATE_PRODUCT)
 * @Post('products')
 * async createProduct() { }
 */
export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
