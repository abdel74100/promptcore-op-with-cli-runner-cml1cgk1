import { SetMetadata } from '@nestjs/common';

export const ALLOW_ANY_ROLE_KEY = 'allowAnyRole';

/**
 * Decorator to allow any authenticated user regardless of role
 * Use this on endpoints that need authentication but no specific role
 * 
 * @example
 * @AllowAnyRole()
 * @Get('profile')
 * async getProfile(@CurrentUser() user: any) {
 *   return this.service.getProfile(user.id);
 * }
 */
export const AllowAnyRole = () => SetMetadata(ALLOW_ANY_ROLE_KEY, true);
