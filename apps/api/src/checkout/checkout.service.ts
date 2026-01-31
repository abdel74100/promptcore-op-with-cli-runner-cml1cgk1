import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StripeService } from '../payments/stripe.service';
import { CartService } from '../cart/cart.service';
import { CouponsService } from '../coupons/coupons.service';
import {
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  ProductStatus,
  VendorStatus,
} from '@prisma/client';
import {
  InitiateCheckoutDto,
  ApplyCouponDto,
  CheckoutSessionResponseDto,
  CheckoutSummaryDto,
  CreateCheckoutOrderDto,
  CheckoutPaymentIntentResponseDto,
} from './dto';

@Injectable()
export class CheckoutService {
  private readonly logger = new Logger(CheckoutService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripeService: StripeService,
    private readonly cartService: CartService,
    private readonly couponsService: CouponsService,
  ) {}

  /**
   * Get checkout summary with cart items, shipping, and tax calculations
   */
  async getCheckoutSummary(
    userId: string,
    shippingAddressId?: string,
    couponCode?: string,
  ): Promise<CheckoutSummaryDto> {
    const cart = await this.cartService.getCart(userId);

    if (!cart.vendors || cart.vendors.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    let shippingAddress = null;
    let shippingCost = 0;

    if (shippingAddressId) {
      shippingAddress = await this.prisma.address.findFirst({
        where: { id: shippingAddressId, userId },
      });

      if (!shippingAddress) {
        throw new NotFoundException('Shipping address not found');
      }

      shippingCost = await this.calculateShippingCost(
        cart.vendors.length,
        shippingAddress.country,
        cart.subtotal,
      );
    }

    const subtotal = cart.subtotal;
    const taxRate = 0.2;
    const taxAmount = subtotal * taxRate;

    let couponDiscount = 0;
    let appliedCoupon = null;

    if (couponCode) {
      try {
        const couponValidation = await this.couponsService.validateCoupon({
          code: couponCode,
          userId,
          cartTotal: subtotal,
        });

        if (couponValidation.isValid) {
          couponDiscount = couponValidation.discountAmount;
          appliedCoupon = {
            code: couponCode,
            type: couponValidation.couponType,
            discountAmount: couponDiscount,
          };
        }
      } catch (error) {
        this.logger.warn(
          `Failed to apply coupon ${couponCode}: ${error.message}`,
        );
      }
    }

    const total = subtotal + taxAmount + shippingCost - couponDiscount;

    return {
      items: cart.vendors,
      subtotal,
      shippingCost,
      taxAmount,
      taxRate,
      couponDiscount,
      appliedCoupon,
      total,
      totalItems: cart.totalItems,
      totalQuantity: cart.totalQuantity,
      shippingAddress: shippingAddress
        ? {
            id: shippingAddress.id,
            firstName: shippingAddress.firstName,
            lastName: shippingAddress.lastName,
            company: shippingAddress.company,
            addressLine1: shippingAddress.addressLine1,
            addressLine2: shippingAddress.addressLine2,
            city: shippingAddress.city,
            state: shippingAddress.state,
            postalCode: shippingAddress.postalCode,
            country: shippingAddress.country,
            phone: shippingAddress.phone,
          }
        : null,
    };
  }

  /**
   * Initiate checkout session and create Stripe PaymentIntent
   */
  async initiateCheckout(
    userId: string,
    initiateCheckoutDto: InitiateCheckoutDto,
  ): Promise<CheckoutSessionResponseDto> {
    const {
      shippingAddressId,
      billingAddressId,
      couponCode,
      savePaymentMethod,
      customerNotes,
    } = initiateCheckoutDto;

    const shippingAddress = await this.prisma.address.findFirst({
      where: { id: shippingAddressId, userId },
    });

    if (!shippingAddress) {
      throw new NotFoundException('Shipping address not found');
    }

    const billingAddress = billingAddressId
      ? await this.prisma.address.findFirst({
          where: { id: billingAddressId, userId },
        })
      : shippingAddress;

    if (billingAddressId && !billingAddress) {
      throw new NotFoundException('Billing address not found');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, firstName: true, lastName: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const checkoutSummary = await this.getCheckoutSummary(
      userId,
      shippingAddressId,
      couponCode,
    );

    if (checkoutSummary.total <= 0) {
      throw new BadRequestException('Invalid checkout amount');
    }

    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                vendor: true,
                variants: true,
              },
            },
            variant: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    for (const item of cart.items) {
      if (item.product.status !== ProductStatus.ACTIVE) {
        throw new BadRequestException(
          `Product "${item.product.name}" is no longer available`,
        );
      }

      if (item.product.vendor.status !== VendorStatus.ACTIVE) {
        throw new BadRequestException(
          `Product "${item.product.name}" from vendor "${item.product.vendor.businessName}" is not available`,
        );
      }

      let availableStock = item.product.stock;
      if (item.variant) {
        if (!item.variant.isAvailable) {
          throw new BadRequestException(
            `Product variant for "${item.product.name}" is no longer available`,
          );
        }
        availableStock = item.variant.stock;
      }

      if (availableStock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for "${item.product.name}". Only ${availableStock} available`,
        );
      }
    }

    const amountInCents = Math.round(checkoutSummary.total * 100);

    const sessionId = `checkout_${Date.now()}_${userId.substring(0, 8)}`;

    const checkoutSession = await this.prisma.$transaction(async (tx) => {
      const session = await tx.checkoutSession.create({
        data: {
          sessionId,
          userId,
          shippingAddressId,
          billingAddressId: billingAddress?.id || shippingAddressId,
          subtotal: checkoutSummary.subtotal,
          shippingCost: checkoutSummary.shippingCost,
          taxAmount: checkoutSummary.taxAmount,
          discountAmount: checkoutSummary.couponDiscount,
          total: checkoutSummary.total,
          couponCode: couponCode || null,
          customerNotes: customerNotes || null,
          cartSnapshot: cart.items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
            price: item.price,
            productName: item.product.name,
          })),
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });

      return session;
    });

    const paymentIntent = await this.stripeService.createPaymentIntent(
      amountInCents,
      'eur',
      {
        customerEmail: user.email,
        metadata: {
          userId,
          checkoutSessionId: sessionId,
          orderType: 'multi_vendor',
          vendorCount: checkoutSummary.items.length.toString(),
        },
      },
    );

    await this.prisma.checkoutSession.update({
      where: { id: checkoutSession.id },
      data: {
        stripePaymentIntentId: paymentIntent.id,
      },
    });

    this.logger.log(
      `Checkout session ${sessionId} initiated for user ${userId} with payment intent ${paymentIntent.id}`,
    );

    return {
      sessionId,
      checkoutSessionId: checkoutSession.id,
      paymentIntentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret,
      amount: checkoutSummary.total,
      currency: 'EUR',
      summary: checkoutSummary,
      expiresAt: checkoutSession.expiresAt,
    };
  }

  /**
   * Create order from checkout session after payment confirmation
   */
  async createOrderFromCheckout(
    userId: string,
    createCheckoutOrderDto: CreateCheckoutOrderDto,
  ): Promise<any> {
    const { sessionId, paymentIntentId } = createCheckoutOrderDto;

    const checkoutSession = await this.prisma.checkoutSession.findFirst({
      where: {
        sessionId,
        userId,
        isCompleted: false,
      },
      include: {
        shippingAddress: true,
        billingAddress: true,
      },
    });

    if (!checkoutSession) {
      throw new NotFoundException('Checkout session not found or already completed');
    }

    if (checkoutSession.expiresAt < new Date()) {
      throw new BadRequestException('Checkout session has expired');
    }

    if (checkoutSession.stripePaymentIntentId !== paymentIntentId) {
      throw new BadRequestException('Payment intent mismatch');
    }

    const paymentIntent = await this.stripeService.retrievePaymentIntent(paymentIntentId);

    if (paymentIntent.status !== 'succeeded' && paymentIntent.status !== 'requires_capture') {
      throw new BadRequestException(
        `Payment not completed. Status: ${paymentIntent.status}`,
      );
    }

    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                vendor: true,
                variants: true,
                images: {
                  where: { isPrimary: true },
                  take: 1,
                },
              },
            },
            variant: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    for (const item of cart.items) {
      if (item.product.status !== ProductStatus.ACTIVE) {
        throw new BadRequestException(
          `Product "${item.product.name}" is no longer available`,
        );
      }

      let availableStock = item.product.stock;
      if (item.variant) {
        if (!item.variant.isAvailable) {
          throw new BadRequestException(
            `Product variant for "${item.product.name}" is no longer available`,
          );
        }
        availableStock = item.variant.stock;
      }

      if (availableStock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for "${item.product.name}". Only ${availableStock} available`,
        );
      }
    }

    const orderNumber = await this.generateOrderNumber();

    const vendorGroups = this.groupCartItemsByVendor(cart.items);

    const orderItemsData: Array<{
      vendorId: string;
      productId: string;
      variantId: string | null;
      productName: string;
      productSlug: string;
      productImage: string | null;
      sku: string | null;
      quantity: number;
      price: number;
      subtotal: number;
      tax: number;
      discount: number;
      total: number;
      commissionRate: number;
      commissionAmount: number;
      vendorPayout: number;
      attributes: any;
    }> = [];

    for (const [vendorId, items] of Object.entries(vendorGroups)) {
      for (const item of items) {
        const product = item.product;
        const variant = item.variant;

        const price = variant?.price || product.price;
        const sku = variant?.sku || product.sku;
        const attributes = variant?.attributes || null;
        const productImage =
          product.images?.[0]?.url || product.thumbnail || null;

        const subtotal = price * item.quantity;
        const taxRate = 0.2;
        const tax = subtotal * taxRate;
        const discount = 0;
        const total = subtotal + tax - discount;

        const commissionRate = product.vendor.commissionRate;
        const commissionAmount = (subtotal * commissionRate) / 100;
        const vendorPayout = subtotal - commissionAmount;

        orderItemsData.push({
          vendorId,
          productId: product.id,
          variantId: item.variantId,
          productName: product.name,
          productSlug: product.slug,
          productImage,
          sku: sku || null,
          quantity: item.quantity,
          price,
          subtotal,
          tax,
          discount,
          total,
          commissionRate,
          commissionAmount,
          vendorPayout,
          attributes,
        });
      }
    }

    const order = await this.prisma.$transaction(async (tx) => {
      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          userId,
          subtotal: checkoutSession.subtotal,
          shippingCost: checkoutSession.shippingCost,
          taxAmount: checkoutSession.taxAmount,
          discountAmount: checkoutSession.discountAmount,
          total: checkoutSession.total,
          paymentStatus: PaymentStatus.PAID,
          paymentMethod: PaymentMethod.STRIPE,
          paidAt: new Date(),
          shippingAddressId: checkoutSession.shippingAddressId,
          billingAddressId: checkoutSession.billingAddressId,
          status: OrderStatus.CONFIRMED,
          customerNotes: checkoutSession.customerNotes,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: {
            include: {
              vendor: {
                select: {
                  id: true,
                  businessName: true,
                  slug: true,
                  logo: true,
                },
              },
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
              variant: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                },
              },
            },
          },
          shippingAddress: true,
          billingAddress: true,
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      await tx.payment.create({
        data: {
          orderId: createdOrder.id,
          amount: checkoutSession.total,
          currency: 'EUR',
          status: PaymentStatus.PAID,
          method: PaymentMethod.STRIPE,
          stripePaymentIntentId: paymentIntentId,
          stripeChargeId: paymentIntent.charges?.data[0]?.id || null,
          cardLast4:
            paymentIntent.charges?.data[0]?.payment_method_details?.card
              ?.last4 || null,
          cardBrand:
            paymentIntent.charges?.data[0]?.payment_method_details?.card
              ?.brand || null,
          paidAt: new Date(),
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: createdOrder.id,
          status: OrderStatus.CONFIRMED,
          notes: 'Order confirmed after payment',
        },
      });

      if (checkoutSession.couponCode) {
        await tx.couponUsage.create({
          data: {
            userId,
            couponCode: checkoutSession.couponCode,
            orderId: createdOrder.id,
            discountAmount: checkoutSession.discountAmount,
          },
        });
      }

      for (const item of cart.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });

        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: {
              stock: {
                decrement: item.quantity,
              },
            },
          });
        }

        await tx.inventoryMovement.create({
          data: {
            productId: item.productId,
            variantId: item.variantId,
            type: 'SALE',
            quantity: -item.quantity,
            referenceType: 'ORDER',
            referenceId: createdOrder.id,
            notes: `Sold in order ${orderNumber}`,
          },
        });
      }

      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      await tx.checkoutSession.update({
        where: { id: checkoutSession.id },
        data: {
          isCompleted: true,
          orderId: createdOrder.id,
          completedAt: new Date(),
        },
      });

      await tx.activityLog.create({
        data: {
          userId,
          action: 'ORDER_PLACED',
          description: `Order ${orderNumber} placed via checkout`,
          metadata: {
            orderId: createdOrder.id,
            orderNumber,
            total: checkoutSession.total,
            paymentIntentId,
          },
        },
      });

      return createdOrder;
    });

    this.logger.log(
      `Order ${orderNumber} created from checkout session ${sessionId} for user ${userId}`,
    );

    return this.formatOrderResponse(order);
  }

  /**
   * Apply coupon code to checkout
   */
  async applyCoupon(
    userId: string,
    applyCouponDto: ApplyCouponDto,
  ): Promise<CheckoutSummaryDto> {
    const { code, shippingAddressId } = applyCouponDto;

    const cart = await this.cartService.getCart(userId);

    if (!cart.vendors || cart.vendors.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    const validation = await this.couponsService.validateCoupon({
      code,
      userId,
      cartTotal: cart.subtotal,
    });

    if (!validation.isValid) {
      throw new BadRequestException(validation.reason || 'Invalid coupon code');
    }

    return this.getCheckoutSummary(userId, shippingAddressId, code);
  }

  /**
   * Get checkout session by ID
   */
  async getCheckoutSession(
    userId: string,
    sessionId: string,
  ): Promise<CheckoutSessionResponseDto> {
    const checkoutSession = await this.prisma.checkoutSession.findFirst({
      where: { sessionId, userId },
      include: {
        shippingAddress: true,
        billingAddress: true,
      },
    });

    if (!checkoutSession) {
      throw new NotFoundException('Checkout session not found');
    }

    const summary = await this.getCheckoutSummary(
      userId,
      checkoutSession.shippingAddressId,
      checkoutSession.couponCode,
    );

    return {
      sessionId: checkoutSession.sessionId,
      checkoutSessionId: checkoutSession.id,
      paymentIntentId: checkoutSession.stripePaymentIntentId,
      clientSecret: null,
      amount: checkoutSession.total,
      currency: 'EUR',
      summary,
      expiresAt: checkoutSession.expiresAt,
      isCompleted: checkoutSession.isCompleted,
      orderId: checkoutSession.orderId,
    };
  }

  /**
   * Calculate shipping cost based on vendor count, destination, and cart value
   */
  private async calculateShippingCost(
    vendorCount: number,
    country: string,
    cartTotal: number,
  ): Promise<number> {
    const freeShippingThreshold = parseFloat(
      process.env.FREE_SHIPPING_THRESHOLD || '50',
    );

    if (cartTotal >= freeShippingThreshold) {
      return 0;
    }

    const baseShippingRate = await this.prisma.shippingRate.findFirst({
      where: {
        country,
        isActive: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const baseRate = baseShippingRate?.rate || 5.0;

    const additionalVendorRate = 2.0;
    const additionalCost = Math.max(0, vendorCount - 1) * additionalVendorRate;

    return baseRate + additionalCost;
  }

  /**
   * Group cart items by vendor
   */
  private groupCartItemsByVendor(cartItems: any[]): Record<string, any[]> {
    return cartItems.reduce((groups, item) => {
      const vendorId = item.product.vendor.id;
      if (!groups[vendorId]) {
        groups[vendorId] = [];
      }
      groups[vendorId].push(item);
      return groups;
    }, {});
  }

  /**
   * Generate unique order number
   */
  private async generateOrderNumber(): Promise<string> {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');

    const count = await this.prisma.order.count({
      where: {
        createdAt: {
          gte: new Date(date.getFullYear(), date.getMonth(), date.getDate()),
        },
      },
    });

    const sequence = (count + 1).toString().padStart(4, '0');

    return `ORD-${year}${month}${day}-${sequence}`;
  }

  /**
   * Format order response
   */
  private formatOrderResponse(order: any): any {
    const vendorGroups: Record<string, any> = {};

    order.items.forEach((item: any) => {
      if (!vendorGroups[item.vendorId]) {
        vendorGroups[item.vendorId] = {
          vendorId: item.vendorId,
          vendorName: item.vendor.businessName,
          vendorSlug: item.vendor.slug,
          vendorLogo: item.vendor.logo,
          items: [],
          itemCount: 0,
          subtotal: 0,
          tax: 0,
          discount: 0,
          shippingCost: 0,
          total: 0,
          commissionAmount: 0,
          vendorPayout: 0,
        };
      }

      vendorGroups[item.vendorId].items.push({
        id: item.id,
        orderId: item.orderId,
        vendorId: item.vendorId,
        productId: item.productId,
        variantId: item.variantId,
        productName: item.productName,
        productSlug: item.productSlug,
        productImage: item.productImage,
        sku: item.sku,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.subtotal,
        tax: item.tax,
        discount: item.discount,
        total: item.total,
        commissionRate: item.commissionRate,
        commissionAmount: item.commissionAmount,
        vendorPayout: item.vendorPayout,
        attributes: item.attributes,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      });

      vendorGroups[item.vendorId].itemCount++;
      vendorGroups[item.vendorId].subtotal += item.subtotal;
      vendorGroups[item.vendorId].tax += item.tax;
      vendorGroups[item.vendorId].discount += item.discount;
      vendorGroups[item.vendorId].total += item.total;
      vendorGroups[item.vendorId].commissionAmount += item.commissionAmount;
      vendorGroups[item.vendorId].vendorPayout += item.vendorPayout;
    });

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      userId: order.userId,
      subtotal: order.subtotal,
      shippingCost: order.shippingCost,
      taxAmount: order.taxAmount,
      discountAmount: order.discountAmount,
      total: order.total,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      paidAt: order.paidAt,
      shippingAddress: {
        id: order.shippingAddress.id,
        firstName: order.shippingAddress.firstName,
        lastName: order.shippingAddress.lastName,
        company: order.shippingAddress.company,
        addressLine1: order.shippingAddress.addressLine1,
        addressLine2: order.shippingAddress.addressLine2,
        city: order.shippingAddress.city,
        state: order.shippingAddress.state,
        postalCode: order.shippingAddress.postalCode,
        country: order.shippingAddress.country,
        phone: order.shippingAddress.phone,
      },
      billingAddress: order.billingAddress
        ? {
            id: order.billingAddress.id,
            firstName: order.billingAddress.firstName,
            lastName: order.billingAddress.lastName,
            company: order.billingAddress.company,
            addressLine1: order.billingAddress.addressLine1,
            addressLine2: order.billingAddress.addressLine2,
            city: order.billingAddress.city,
            state: order.billingAddress.state,
            postalCode: order.billingAddress.postalCode,
            country: order.billingAddress.country,
            phone: order.billingAddress.phone,
          }
        : null,
      trackingNumber: order.trackingNumber,
      carrier: order.carrier,
      estimatedDelivery: order.estimatedDelivery,
      shippedAt: order.shippedAt,
      deliveredAt: order.deliveredAt,
      status: order.status,
      customerNotes: order.customerNotes,
      vendorGroups: Object.values(vendorGroups),
      totalItems: order.items.length,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      cancelledAt: order.cancelledAt,
      cancellationReason: order.cancellationReason,
    };
  }
}
