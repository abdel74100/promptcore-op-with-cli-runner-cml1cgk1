import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  UserRole,
  ProductStatus,
} from '@prisma/client';
import {
  CreateOrderDto,
  OrderResponseDto,
  UpdateOrderStatusDto,
  OrderQueryDto,
  OrderItemResponseDto,
  VendorSubOrderDto,
} from './dto';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create an order from cart with SubOrder splitting per vendor
   */
  async createOrder(
    userId: string,
    createOrderDto: CreateOrderDto,
  ): Promise<OrderResponseDto> {
    const {
      shippingAddressId,
      billingAddressId,
      paymentMethod,
      customerNotes,
    } = createOrderDto;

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

    const cartItems = await this.prisma.cartItem.findMany({
      where: { userId },
      include: {
        product: {
          include: {
            vendor: true,
            variants: true,
          },
        },
      },
    });

    if (cartItems.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    for (const item of cartItems) {
      if (item.product.status !== ProductStatus.ACTIVE) {
        throw new BadRequestException(
          `Product "${item.product.name}" is no longer available`,
        );
      }

      let availableStock = item.product.stock;
      if (item.variantId) {
        const variant = item.product.variants.find(
          (v) => v.id === item.variantId,
        );
        if (!variant || !variant.isAvailable) {
          throw new BadRequestException(
            `Product variant for "${item.product.name}" is no longer available`,
          );
        }
        availableStock = variant.stock;
      }

      if (availableStock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for "${item.product.name}". Only ${availableStock} available`,
        );
      }
    }

    const orderNumber = await this.generateOrderNumber();

    let orderSubtotal = 0;
    let orderTaxAmount = 0;
    let orderShippingCost = 0;

    const vendorGroups = this.groupCartItemsByVendor(cartItems);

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
        const variant = item.variantId
          ? product.variants.find((v) => v.id === item.variantId)
          : null;

        const price = variant?.price || product.price;
        const sku = variant?.sku || product.sku;
        const attributes = variant?.attributes || null;
        const productImage =
          product.images?.[0]?.url || product.thumbnail || null;

        const subtotal = price * item.quantity;
        const tax = subtotal * 0.2;
        const discount = 0;
        const total = subtotal + tax - discount;

        const commissionRate = product.vendor.commissionRate;
        const commissionAmount = (subtotal * commissionRate) / 100;
        const vendorPayout = subtotal - commissionAmount;

        orderSubtotal += subtotal;
        orderTaxAmount += tax;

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

      orderShippingCost += 5.0;
    }

    const orderTotal = orderSubtotal + orderTaxAmount + orderShippingCost;

    const order = await this.prisma.$transaction(async (tx) => {
      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          userId,
          subtotal: orderSubtotal,
          shippingCost: orderShippingCost,
          taxAmount: orderTaxAmount,
          discountAmount: 0,
          total: orderTotal,
          paymentStatus: PaymentStatus.PENDING,
          paymentMethod,
          shippingAddressId,
          billingAddressId: billingAddress?.id || shippingAddressId,
          status: OrderStatus.PENDING,
          customerNotes: customerNotes || null,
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

      await tx.orderStatusHistory.create({
        data: {
          orderId: createdOrder.id,
          status: OrderStatus.PENDING,
          notes: 'Order created',
        },
      });

      for (const item of cartItems) {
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
      }

      await tx.cartItem.deleteMany({
        where: { userId },
      });

      await tx.activityLog.create({
        data: {
          userId,
          action: 'ORDER_PLACED',
          description: `Order ${orderNumber} placed`,
          metadata: {
            orderId: createdOrder.id,
            orderNumber,
            total: orderTotal,
          },
        },
      });

      return createdOrder;
    });

    this.logger.log(
      `Order ${orderNumber} created for user ${userId} with ${orderItemsData.length} items`,
    );

    return this.formatOrderResponse(order);
  }

  /**
   * Get order by ID
   */
  async getOrderById(
    orderId: string,
    userId: string,
    userRole: UserRole,
  ): Promise<OrderResponseDto> {
    const where: any = { id: orderId };

    if (userRole === UserRole.CUSTOMER) {
      where.userId = userId;
    } else if (userRole === UserRole.VENDOR) {
      where.items = {
        some: {
          vendor: {
            userId,
          },
        },
      };
    }

    const order = await this.prisma.order.findFirst({
      where,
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
        statusHistory: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        payments: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.formatOrderResponse(order);
  }

  /**
   * Get user's orders
   */
  async getUserOrders(
    userId: string,
    query: OrderQueryDto,
  ): Promise<{ orders: OrderResponseDto[]; total: number; page: number; limit: number }> {
    const { page = 1, limit = 10, status, paymentStatus } = query;
    const skip = (page - 1) * limit;

    const where: any = { userId };

    if (status) {
      where.status = status;
    }

    if (paymentStatus) {
      where.paymentStatus = paymentStatus;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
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
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      orders: orders.map((order) => this.formatOrderResponse(order)),
      total,
      page,
      limit,
    };
  }

  /**
   * Get vendor's orders (SubOrders)
   */
  async getVendorOrders(
    userId: string,
    query: OrderQueryDto,
  ): Promise<{ orders: OrderResponseDto[]; total: number; page: number; limit: number }> {
    const { page = 1, limit = 10, status } = query;
    const skip = (page - 1) * limit;

    const vendor = await this.prisma.vendor.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    const where: any = {
      items: {
        some: {
          vendorId: vendor.id,
        },
      },
    };

    if (status) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: {
            where: {
              vendorId: vendor.id,
            },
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
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      orders: orders.map((order) => this.formatOrderResponse(order, vendor.id)),
      total,
      page,
      limit,
    };
  }

  /**
   * Update order status
   */
  async updateOrderStatus(
    orderId: string,
    userId: string,
    userRole: UserRole,
    updateStatusDto: UpdateOrderStatusDto,
  ): Promise<OrderResponseDto> {
    const { status, notes } = updateStatusDto;

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            vendor: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (userRole === UserRole.CUSTOMER) {
      if (order.userId !== userId) {
        throw new ForbiddenException('You can only update your own orders');
      }

      if (status !== OrderStatus.CANCELLED) {
        throw new BadRequestException('Customers can only cancel orders');
      }

      if (
        ![OrderStatus.PENDING, OrderStatus.PROCESSING].includes(order.status)
      ) {
        throw new BadRequestException('Order cannot be cancelled at this stage');
      }
    } else if (userRole === UserRole.VENDOR) {
      const vendor = await this.prisma.vendor.findUnique({
        where: { userId },
      });

      if (!vendor) {
        throw new NotFoundException('Vendor not found');
      }

      const hasVendorItems = order.items.some(
        (item) => item.vendorId === vendor.id,
      );

      if (!hasVendorItems) {
        throw new ForbiddenException('You can only update your own orders');
      }
    }

    const updatedOrder = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          status,
          cancelledAt:
            status === OrderStatus.CANCELLED ? new Date() : order.cancelledAt,
          shippedAt:
            status === OrderStatus.SHIPPED ? new Date() : order.shippedAt,
          deliveredAt:
            status === OrderStatus.DELIVERED ? new Date() : order.deliveredAt,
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

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status,
          notes: notes || null,
          changedBy: userId,
        },
      });

      if (status === OrderStatus.CANCELLED) {
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: {
                increment: item.quantity,
              },
            },
          });

          if (item.variantId) {
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: {
                stock: {
                  increment: item.quantity,
                },
              },
            });
          }
        }
      }

      await tx.activityLog.create({
        data: {
          userId: order.userId,
          action: 'ORDER_STATUS_UPDATED',
          description: `Order ${order.orderNumber} status changed to ${status}`,
          metadata: {
            orderId,
            orderNumber: order.orderNumber,
            oldStatus: order.status,
            newStatus: status,
            changedBy: userId,
          },
        },
      });

      return updated;
    });

    this.logger.log(
      `Order ${order.orderNumber} status updated to ${status} by user ${userId}`,
    );

    return this.formatOrderResponse(updatedOrder);
  }

  /**
   * Cancel order
   */
  async cancelOrder(
    orderId: string,
    userId: string,
    reason?: string,
  ): Promise<OrderResponseDto> {
    return this.updateOrderStatus(orderId, userId, UserRole.CUSTOMER, {
      status: OrderStatus.CANCELLED,
      notes: reason,
    });
  }

  /**
   * Get all orders (admin)
   */
  async getAllOrders(
    query: OrderQueryDto,
  ): Promise<{ orders: OrderResponseDto[]; total: number; page: number; limit: number }> {
    const { page = 1, limit = 10, status, paymentStatus, search } = query;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (paymentStatus) {
      where.paymentStatus = paymentStatus;
    }

    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { user: { firstName: { contains: search, mode: 'insensitive' } } },
        { user: { lastName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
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
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      orders: orders.map((order) => this.formatOrderResponse(order)),
      total,
      page,
      limit,
    };
  }

  /**
   * Generate unique order number
   */
  private async generateOrderNumber(): Promise<string> {
    const prefix = 'OP';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    const orderNumber = `${prefix}-${timestamp}-${random}`;

    const existing = await this.prisma.order.findUnique({
      where: { orderNumber },
    });

    if (existing) {
      return this.generateOrderNumber();
    }

    return orderNumber;
  }

  /**
   * Group cart items by vendor
   */
  private groupCartItemsByVendor(cartItems: any[]): Record<string, any[]> {
    return cartItems.reduce((groups, item) => {
      const vendorId = item.product.vendorId;
      if (!groups[vendorId]) {
        groups[vendorId] = [];
      }
      groups[vendorId].push(item);
      return groups;
    }, {});
  }

  /**
   * Group order items by vendor (for SubOrder logic)
   */
  private groupOrderItemsByVendor(
    orderItems: any[],
    filterVendorId?: string,
  ): VendorSubOrderDto[] {
    const vendorMap = new Map<string, any[]>();

    for (const item of orderItems) {
      if (filterVendorId && item.vendorId !== filterVendorId) {
        continue;
      }

      if (!vendorMap.has(item.vendorId)) {
        vendorMap.set(item.vendorId, []);
      }
      vendorMap.get(item.vendorId)!.push(item);
    }

    const subOrders: VendorSubOrderDto[] = [];

    for (const [vendorId, items] of vendorMap.entries()) {
      const vendorInfo = items[0].vendor;

      let subtotal = 0;
      let tax = 0;
      let total = 0;
      let vendorEarnings = 0;
      let platformCommission = 0;

      const formattedItems: OrderItemResponseDto[] = items.map((item) => {
        subtotal += item.subtotal;
        tax += item.tax;
        total += item.total;
        vendorEarnings += item.vendorPayout;
        platformCommission += item.commissionAmount;

        return {
          id: item.id,
          productId: item.productId,
          productName: item.productName,
          productSlug: item.productSlug,
          productImage: item.productImage,
          variantId: item.variantId,
          variantName: item.variant?.name || null,
          sku: item.sku,
          quantity: item.quantity,
          price: item.price,
          subtotal: item.subtotal,
          tax: item.tax,
          discount: item.discount,
          total: item.total,
          attributes: item.attributes,
        };
      });

      subOrders.push({
        vendorId,
        vendorName: vendorInfo.businessName,
        vendorSlug: vendorInfo.slug,
        vendorLogo: vendorInfo.logo,
        items: formattedItems,
        itemCount: items.length,
        subtotal,
        tax,
        total,
        vendorEarnings,
        platformCommission,
      });
    }

    return subOrders;
  }

  /**
   * Format order response with SubOrder grouping
   */
  private formatOrderResponse(order: any, filterVendorId?: string): OrderResponseDto {
    const vendorSubOrders = this.groupOrderItemsByVendor(
      order.items,
      filterVendorId,
    );

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      subtotal: order.subtotal,
      shippingCost: order.shippingCost,
      taxAmount: order.taxAmount,
      discountAmount: order.discountAmount,
      total: order.total,
      customer: {
        id: order.user.id,
        email: order.user.email,
        firstName: order.user.firstName,
        lastName: order.user.lastName,
      },
      shippingAddress: order.shippingAddress,
      billingAddress: order.billingAddress,
      vendorSubOrders,
      trackingNumber: order.trackingNumber,
      carrier: order.carrier,
      estimatedDelivery: order.estimatedDelivery,
      customerNotes: order.customerNotes,
      paidAt: order.paidAt,
      shippedAt: order.shippedAt,
      deliveredAt: order.deliveredAt,
      cancelledAt: order.cancelledAt,
      cancellationReason: order.cancellationReason,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}
