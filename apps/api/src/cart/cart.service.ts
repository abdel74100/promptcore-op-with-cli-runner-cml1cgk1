import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProductStatus, VendorStatus } from '@prisma/client';
import {
  AddToCartDto,
  UpdateCartItemDto,
  CartResponseDto,
  VendorCartGroupDto,
  CartItemResponseDto,
  CartSummaryDto,
} from './dto';

@Injectable()
export class CartService {
  private readonly logger = new Logger(CartService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get or create user's cart
   */
  private async getOrCreateCart(userId: string) {
    let cart = await this.prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: { userId },
      });
      this.logger.log(`Created new cart for user ${userId}`);
    }

    return cart;
  }

  /**
   * Get user's cart with items grouped by vendor
   */
  async getCart(userId: string): Promise<CartResponseDto> {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                vendor: {
                  select: {
                    id: true,
                    businessName: true,
                    slug: true,
                    logo: true,
                    status: true,
                  },
                },
                images: {
                  where: { isPrimary: true },
                  take: 1,
                },
              },
            },
            variant: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return {
        vendors: [],
        totalItems: 0,
        totalQuantity: 0,
        subtotal: 0,
        discount: 0,
        total: 0,
        updatedAt: new Date(),
      };
    }

    const vendorGroups = this.groupItemsByVendor(cart.items);

    let totalItems = 0;
    let totalQuantity = 0;
    let subtotal = 0;
    let discount = 0;

    const vendors: VendorCartGroupDto[] = vendorGroups.map((group) => {
      const groupSubtotal = group.items.reduce(
        (sum, item) => sum + item.subtotal,
        0,
      );
      const groupDiscount = group.items.reduce(
        (sum, item) => sum + (item.discount || 0),
        0,
      );

      totalItems += group.items.length;
      totalQuantity += group.items.reduce(
        (sum, item) => sum + item.quantity,
        0,
      );
      subtotal += groupSubtotal;
      discount += groupDiscount;

      return {
        vendorId: group.vendorId,
        vendorName: group.vendorName,
        vendorSlug: group.vendorSlug,
        vendorLogo: group.vendorLogo,
        items: group.items,
        itemCount: group.items.length,
        subtotal: groupSubtotal,
        discount: groupDiscount,
        total: groupSubtotal - groupDiscount,
      };
    });

    return {
      vendors,
      totalItems,
      totalQuantity,
      subtotal,
      discount,
      total: subtotal - discount,
      updatedAt: cart.updatedAt,
    };
  }

  /**
   * Get cart summary (item count and total)
   */
  async getCartSummary(userId: string): Promise<CartSummaryDto> {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return {
        itemCount: 0,
        totalQuantity: 0,
        total: 0,
      };
    }

    const totalQuantity = cart.items.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );

    let total = 0;
    for (const item of cart.items) {
      const price = this.getItemPrice(item.product, item.variant);
      total += price * item.quantity;
    }

    return {
      itemCount: cart.items.length,
      totalQuantity,
      total,
    };
  }

  /**
   * Add item to cart
   */
  async addToCart(
    userId: string,
    addToCartDto: AddToCartDto,
  ): Promise<CartResponseDto> {
    const { productId, variantId, quantity } = addToCartDto;

    const product = await this.prisma.product.findFirst({
      where: { id: productId, deletedAt: null },
      include: {
        vendor: {
          select: {
            id: true,
            status: true,
          },
        },
        variants: variantId ? { where: { id: variantId } } : true,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.status !== ProductStatus.ACTIVE) {
      throw new BadRequestException('Product is not available for purchase');
    }

    if (product.vendor.status !== VendorStatus.ACTIVE) {
      throw new BadRequestException('Vendor is not currently active');
    }

    let availableStock = product.stock;
    let variant = null;
    let price = product.price;

    if (variantId) {
      variant = product.variants.find((v) => v.id === variantId);
      if (!variant) {
        throw new NotFoundException('Product variant not found');
      }

      if (!variant.isAvailable) {
        throw new BadRequestException('Product variant is not available');
      }

      availableStock = variant.stock;
      price = variant.price;
    }

    if (availableStock < quantity) {
      throw new BadRequestException(
        `Only ${availableStock} items available in stock`,
      );
    }

    const cart = await this.getOrCreateCart(userId);

    const existingCartItem = await this.prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        productId,
        variantId: variantId || null,
      },
    });

    if (existingCartItem) {
      const newQuantity = existingCartItem.quantity + quantity;

      if (newQuantity > availableStock) {
        throw new BadRequestException(
          `Cannot add more items. Maximum ${availableStock} items available`,
        );
      }

      await this.prisma.cartItem.update({
        where: { id: existingCartItem.id },
        data: { quantity: newQuantity },
      });

      this.logger.log(
        `Updated cart item ${existingCartItem.id} for user ${userId}: quantity ${newQuantity}`,
      );
    } else {
      await this.prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          variantId: variantId || null,
          quantity,
          price,
        },
      });

      this.logger.log(`Added product ${productId} to cart for user ${userId}`);
    }

    return this.getCart(userId);
  }

  /**
   * Update cart item quantity
   */
  async updateCartItem(
    userId: string,
    cartItemId: string,
    updateCartItemDto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    const { quantity } = updateCartItemDto;

    const cart = await this.getOrCreateCart(userId);

    const cartItem = await this.prisma.cartItem.findFirst({
      where: { id: cartItemId, cartId: cart.id },
      include: {
        product: true,
        variant: true,
      },
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
    }

    let availableStock = cartItem.product.stock;

    if (cartItem.variant) {
      availableStock = cartItem.variant.stock;
    }

    if (quantity > availableStock) {
      throw new BadRequestException(
        `Only ${availableStock} items available in stock`,
      );
    }

    await this.prisma.cartItem.update({
      where: { id: cartItemId },
      data: { quantity },
    });

    this.logger.log(
      `Updated cart item ${cartItemId} quantity to ${quantity} for user ${userId}`,
    );

    return this.getCart(userId);
  }

  /**
   * Remove item from cart
   */
  async removeFromCart(
    userId: string,
    cartItemId: string,
  ): Promise<CartResponseDto> {
    const cart = await this.getOrCreateCart(userId);

    const cartItem = await this.prisma.cartItem.findFirst({
      where: { id: cartItemId, cartId: cart.id },
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
    }

    await this.prisma.cartItem.delete({
      where: { id: cartItemId },
    });

    this.logger.log(`Removed cart item ${cartItemId} for user ${userId}`);

    return this.getCart(userId);
  }

  /**
   * Clear entire cart
   */
  async clearCart(userId: string): Promise<void> {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      return;
    }

    const result = await this.prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    this.logger.log(
      `Cleared cart for user ${userId}: ${result.count} items removed`,
    );
  }

  /**
   * Clear cart items from specific vendor
   */
  async clearVendorCart(
    userId: string,
    vendorId: string,
  ): Promise<CartResponseDto> {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!cart) {
      throw new NotFoundException('Cart not found');
    }

    const vendorCartItems = cart.items.filter(
      (item) => item.product.vendorId === vendorId,
    );

    if (vendorCartItems.length === 0) {
      throw new NotFoundException('No items found for this vendor in cart');
    }

    const itemIds = vendorCartItems.map((item) => item.id);

    const result = await this.prisma.cartItem.deleteMany({
      where: {
        id: { in: itemIds },
      },
    });

    this.logger.log(
      `Cleared ${result.count} items from vendor ${vendorId} for user ${userId}`,
    );

    return this.getCart(userId);
  }

  /**
   * Validate cart before checkout
   */
  async validateCart(userId: string): Promise<{
    valid: boolean;
    errors: string[];
    warnings: string[];
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                vendor: true,
              },
            },
            variant: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      errors.push('Cart is empty');
      return { valid: false, errors, warnings };
    }

    for (const item of cart.items) {
      const product = item.product;
      const variant = item.variant;

      if (product.deletedAt) {
        errors.push(`Product "${product.name}" is no longer available`);
        continue;
      }

      if (product.status !== ProductStatus.ACTIVE) {
        errors.push(`Product "${product.name}" is not available for purchase`);
        continue;
      }

      if (product.vendor.status !== VendorStatus.ACTIVE) {
        errors.push(
          `Vendor "${product.vendor.businessName}" is not currently active`,
        );
        continue;
      }

      if (variant) {
        if (!variant.isAvailable) {
          errors.push(
            `Product variant "${product.name} - ${variant.name}" is not available`,
          );
          continue;
        }

        if (item.quantity > variant.stock) {
          errors.push(
            `Insufficient stock for "${product.name} - ${variant.name}". Only ${variant.stock} available`,
          );
          continue;
        }

        if (variant.stock < 5 && variant.stock >= item.quantity) {
          warnings.push(
            `Low stock for "${product.name} - ${variant.name}". Only ${variant.stock} remaining`,
          );
        }
      } else {
        if (item.quantity > product.stock) {
          errors.push(
            `Insufficient stock for "${product.name}". Only ${product.stock} available`,
          );
          continue;
        }

        if (product.stock < 5 && product.stock >= item.quantity) {
          warnings.push(
            `Low stock for "${product.name}". Only ${product.stock} remaining`,
          );
        }
      }

      const currentPrice = variant ? variant.price : product.price;
      if (Math.abs(item.price - currentPrice) > 0.01) {
        warnings.push(
          `Price changed for "${product.name}". Was ${item.price}, now ${currentPrice}`,
        );
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Sync cart with latest product data
   */
  async syncCart(userId: string): Promise<CartResponseDto> {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                vendor: true,
              },
            },
            variant: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return this.getCart(userId);
    }

    const itemsToRemove: string[] = [];
    const itemsToUpdate: Array<{ id: string; quantity: number; price: number }> =
      [];

    for (const item of cart.items) {
      const product = item.product;
      const variant = item.variant;

      if (
        product.deletedAt ||
        product.status !== ProductStatus.ACTIVE ||
        product.vendor.status !== VendorStatus.ACTIVE
      ) {
        itemsToRemove.push(item.id);
        continue;
      }

      if (variant && !variant.isAvailable) {
        itemsToRemove.push(item.id);
        continue;
      }

      const availableStock = variant ? variant.stock : product.stock;
      const currentPrice = variant ? variant.price : product.price;

      if (item.quantity > availableStock) {
        if (availableStock === 0) {
          itemsToRemove.push(item.id);
        } else {
          itemsToUpdate.push({
            id: item.id,
            quantity: availableStock,
            price: currentPrice,
          });
        }
      } else if (Math.abs(item.price - currentPrice) > 0.01) {
        itemsToUpdate.push({
          id: item.id,
          quantity: item.quantity,
          price: currentPrice,
        });
      }
    }

    if (itemsToRemove.length > 0) {
      await this.prisma.cartItem.deleteMany({
        where: { id: { in: itemsToRemove } },
      });
      this.logger.log(
        `Removed ${itemsToRemove.length} unavailable items from cart for user ${userId}`,
      );
    }

    for (const update of itemsToUpdate) {
      await this.prisma.cartItem.update({
        where: { id: update.id },
        data: {
          quantity: update.quantity,
          price: update.price,
        },
      });
    }

    if (itemsToUpdate.length > 0) {
      this.logger.log(
        `Updated ${itemsToUpdate.length} cart items for user ${userId}`,
      );
    }

    return this.getCart(userId);
  }

  /**
   * Merge guest cart with user cart after login
   */
  async mergeGuestCart(
    userId: string,
    guestCartItems: AddToCartDto[],
  ): Promise<CartResponseDto> {
    if (!guestCartItems || guestCartItems.length === 0) {
      return this.getCart(userId);
    }

    const cart = await this.getOrCreateCart(userId);

    for (const guestItem of guestCartItems) {
      try {
        const product = await this.prisma.product.findFirst({
          where: {
            id: guestItem.productId,
            deletedAt: null,
            status: ProductStatus.ACTIVE,
          },
          include: {
            vendor: true,
            variants: guestItem.variantId
              ? { where: { id: guestItem.variantId } }
              : true,
          },
        });

        if (!product || product.vendor.status !== VendorStatus.ACTIVE) {
          continue;
        }

        let availableStock = product.stock;
        let price = product.price;

        if (guestItem.variantId) {
          const variant = product.variants.find(
            (v) => v.id === guestItem.variantId,
          );
          if (!variant || !variant.isAvailable) {
            continue;
          }
          availableStock = variant.stock;
          price = variant.price;
        }

        const existingCartItem = await this.prisma.cartItem.findFirst({
          where: {
            cartId: cart.id,
            productId: guestItem.productId,
            variantId: guestItem.variantId || null,
          },
        });

        if (existingCartItem) {
          const newQuantity = Math.min(
            existingCartItem.quantity + guestItem.quantity,
            availableStock,
          );

          await this.prisma.cartItem.update({
            where: { id: existingCartItem.id },
            data: { quantity: newQuantity },
          });
        } else {
          const quantity = Math.min(guestItem.quantity, availableStock);
          if (quantity > 0) {
            await this.prisma.cartItem.create({
              data: {
                cartId: cart.id,
                productId: guestItem.productId,
                variantId: guestItem.variantId || null,
                quantity,
                price,
              },
            });
          }
        }
      } catch (error) {
        this.logger.error(
          `Error merging guest cart item: ${error.message}`,
          error.stack,
        );
      }
    }

    this.logger.log(
      `Merged ${guestCartItems.length} guest cart items for user ${userId}`,
    );

    return this.getCart(userId);
  }

  /**
   * Group cart items by vendor
   */
  private groupItemsByVendor(cartItems: any[]): any[] {
    const vendorMap = new Map<string, any>();

    for (const item of cartItems) {
      const vendor = item.product.vendor;
      const vendorId = vendor.id;

      if (!vendorMap.has(vendorId)) {
        vendorMap.set(vendorId, {
          vendorId,
          vendorName: vendor.businessName,
          vendorSlug: vendor.slug,
          vendorLogo: vendor.logo,
          items: [],
        });
      }

      const price = this.getItemPrice(item.product, item.variant);
      const compareAtPrice = this.getItemCompareAtPrice(
        item.product,
        item.variant,
      );
      const stock = item.variant ? item.variant.stock : item.product.stock;
      const isAvailable = this.checkItemAvailability(
        item.product,
        item.variant,
      );

      const subtotal = price * item.quantity;
      const discount = compareAtPrice
        ? (compareAtPrice - price) * item.quantity
        : 0;

      const cartItemDto: CartItemResponseDto = {
        id: item.id,
        productId: item.product.id,
        productName: item.product.name,
        productSlug: item.product.slug,
        productImage:
          item.product.images.length > 0
            ? item.product.images[0].url
            : undefined,
        vendorId: vendor.id,
        vendorName: vendor.businessName,
        vendorSlug: vendor.slug,
        variantId: item.variant?.id,
        variantName: item.variant?.name,
        quantity: item.quantity,
        price,
        compareAtPrice,
        stock,
        isAvailable,
        subtotal,
        discount: discount > 0 ? discount : undefined,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      };

      vendorMap.get(vendorId).items.push(cartItemDto);
    }

    return Array.from(vendorMap.values());
  }

  /**
   * Get item price (variant price if available, otherwise product price)
   */
  private getItemPrice(product: any, variant: any): number {
    return variant ? variant.price : product.price;
  }

  /**
   * Get item compare at price for discount calculation
   */
  private getItemCompareAtPrice(product: any, variant: any): number | undefined {
    const compareAtPrice = variant
      ? variant.compareAtPrice
      : product.compareAtPrice;
    return compareAtPrice && compareAtPrice > 0 ? compareAtPrice : undefined;
  }

  /**
   * Check if item is available for purchase
   */
  private checkItemAvailability(product: any, variant: any): boolean {
    if (product.status !== ProductStatus.ACTIVE) {
      return false;
    }

    if (variant && !variant.isAvailable) {
      return false;
    }

    const stock = variant ? variant.stock : product.stock;
    return stock > 0;
  }
}
