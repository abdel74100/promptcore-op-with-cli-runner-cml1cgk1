import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Decorator to mark an endpoint as public (no authentication required)
 * Use this on routes that should be accessible without a JWT token
 * 
 * @example
 * @Public()
 * @Get('public-endpoint')
 * async getPublicData() {
 *   return this.service.getPublicData();
 * }
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
