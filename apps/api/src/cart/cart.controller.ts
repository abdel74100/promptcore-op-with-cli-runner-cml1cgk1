import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import {
  AddToCartDto,
  UpdateCartItemDto,
  CartResponseDto,
  CartSummaryDto,
} from './dto';

@ApiTags('Cart')
@Controller('cart')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Get user cart with items grouped by vendor' })
  @ApiResponse({
    status: 200,
    description: 'Cart retrieved successfully',
    type: CartResponseDto,
  })
  async getCart(@Request() req): Promise<CartResponseDto> {
    return this.cartService.getCart(req.user.id);
  }

  @Get('summary')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Get cart summary (item count and total)' })
  @ApiResponse({
    status: 200,
    description: 'Cart summary retrieved successfully',
    type: CartSummaryDto,
  })
  async getCartSummary(@Request() req): Promise<CartSummaryDto> {
    return this.cartService.getCartSummary(req.user.id);
  }

  @Post('items')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Add item to cart' })
  @ApiResponse({
    status: 201,
    description: 'Item added to cart successfully',
    type: CartResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - invalid data or insufficient stock' })
  @ApiResponse({ status: 404, description: 'Product or variant not found' })
  async addToCart(
    @Request() req,
    @Body() addToCartDto: AddToCartDto,
  ): Promise<CartResponseDto> {
    return this.cartService.addToCart(req.user.id, addToCartDto);
  }

  @Put('items/:id')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Update cart item quantity' })
  @ApiParam({ name: 'id', description: 'Cart item ID' })
  @ApiResponse({
    status: 200,
    description: 'Cart item updated successfully',
    type: CartResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - insufficient stock' })
  @ApiResponse({ status: 404, description: 'Cart item not found' })
  async updateCartItem(
    @Request() req,
    @Param('id') cartItemId: string,
    @Body() updateCartItemDto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    return this.cartService.updateCartItem(req.user.id, cartItemId, updateCartItemDto);
  }

  @Delete('items/:id')
  @Roles(UserRole.CUSTOMER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove item from cart' })
  @ApiParam({ name: 'id', description: 'Cart item ID' })
  @ApiResponse({
    status: 200,
    description: 'Item removed from cart successfully',
    type: CartResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Cart item not found' })
  async removeFromCart(
    @Request() req,
    @Param('id') cartItemId: string,
  ): Promise<CartResponseDto> {
    return this.cartService.removeFromCart(req.user.id, cartItemId);
  }

  @Delete()
  @Roles(UserRole.CUSTOMER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Clear entire cart' })
  @ApiResponse({ status: 204, description: 'Cart cleared successfully' })
  async clearCart(@Request() req): Promise<void> {
    return this.cartService.clearCart(req.user.id);
  }

  @Delete('vendors/:vendorId')
  @Roles(UserRole.CUSTOMER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clear all items from a specific vendor' })
  @ApiParam({ name: 'vendorId', description: 'Vendor ID' })
  @ApiResponse({
    status: 200,
    description: 'Vendor cart cleared successfully',
    type: CartResponseDto,
  })
  @ApiResponse({ status: 404, description: 'No cart items found for this vendor' })
  async clearVendorCart(
    @Request() req,
    @Param('vendorId') vendorId: string,
  ): Promise<CartResponseDto> {
    return this.cartService.clearVendorCart(req.user.id, vendorId);
  }

  @Post('validate')
  @Roles(UserRole.CUSTOMER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validate cart before checkout' })
  @ApiResponse({
    status: 200,
    description: 'Cart validation completed',
    schema: {
      type: 'object',
      properties: {
        valid: { type: 'boolean' },
        errors: { type: 'array', items: { type: 'string' } },
        warnings: { type: 'array', items: { type: 'string' } },
      },
    },
  })
  async validateCart(@Request() req): Promise<{
    valid: boolean;
    errors: string[];
    warnings: string[];
  }> {
    return this.cartService.validateCart(req.user.id);
  }

  @Post('sync')
  @Roles(UserRole.CUSTOMER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sync cart with latest product data',
    description: 'Updates quantities and removes unavailable items',
  })
  @ApiResponse({
    status: 200,
    description: 'Cart synced successfully',
    type: CartResponseDto,
  })
  async syncCart(@Request() req): Promise<CartResponseDto> {
    return this.cartService.syncCart(req.user.id);
  }

  @Post('merge')
  @Roles(UserRole.CUSTOMER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Merge guest cart with user cart after login',
    description: 'Used to transfer items from guest session to authenticated user',
  })
  @ApiResponse({
    status: 200,
    description: 'Guest cart merged successfully',
    type: CartResponseDto,
  })
  async mergeGuestCart(
    @Request() req,
    @Body() guestCartItems: AddToCartDto[],
  ): Promise<CartResponseDto> {
    return this.cartService.mergeGuestCart(req.user.id, guestCartItems);
  }
}
