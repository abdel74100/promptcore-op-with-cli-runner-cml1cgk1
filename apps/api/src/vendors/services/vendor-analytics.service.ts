import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { OrderStatus, PaymentStatus, ProductStatus } from '@prisma/client';

export interface DashboardOverview {
  revenue: RevenueMetrics;
  orders: OrderMetrics;
  products: ProductMetrics;
  customers: CustomerMetrics;
}

export interface RevenueMetrics {
  total: number;
  thisMonth: number;
  lastMonth: number;
  growth: number;
  pendingPayout: number;
  totalPayout: number;
  averageOrderValue: number;
}

export interface OrderMetrics {
  total: number;
  pending: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  thisMonth: number;
  lastMonth: number;
  growth: number;
}

export interface ProductMetrics {
  total: number;
  active: number;
  draft: number;
  outOfStock: number;
  lowStock: number;
  totalViews: number;
  totalSales: number;
  conversionRate: number;
}

export interface CustomerMetrics {
  total: number;
  returning: number;
  new: number;
  averageLifetimeValue: number;
}

export interface SalesChartData {
  date: string;
  sales: number;
  orders: number;
  revenue: number;
}

export interface TopProduct {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  totalSales: number;
  revenue: number;
  stock: number;
  rating: number;
}

export interface RecentOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  itemCount: number;
  createdAt: Date;
}

export interface CategoryPerformance {
  categoryId: string;
  categoryName: string;
  productCount: number;
  totalSales: number;
  revenue: number;
  averageRating: number;
}

export interface InventoryAlert {
  productId: string;
  productName: string;
  productSlug: string;
  currentStock: number;
  lowStockThreshold: number;
  status: ProductStatus;
  variantId?: string;
  variantName?: string;
}

@Injectable()
export class VendorAnalyticsService {
  private readonly logger = new Logger(VendorAnalyticsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get comprehensive dashboard overview for vendor
   */
  async getDashboardOverview(vendorId: string): Promise<DashboardOverview> {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: vendorId },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${vendorId} not found`);
    }

    const [revenue, orders, products, customers] = await Promise.all([
      this.getRevenueMetrics(vendorId),
      this.getOrderMetrics(vendorId),
      this.getProductMetrics(vendorId),
      this.getCustomerMetrics(vendorId),
    ]);

    return {
      revenue,
      orders,
      products,
      customers,
    };
  }

  /**
   * Get revenue metrics for vendor
   */
  async getRevenueMetrics(vendorId: string): Promise<RevenueMetrics> {
    const now = new Date();
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const [totalRevenue, thisMonthRevenue, lastMonthRevenue, pendingPayouts, totalPayouts, orderStats] =
      await Promise.all([
        this.prisma.orderItem.aggregate({
          where: {
            vendorId,
            order: {
              paymentStatus: PaymentStatus.PAID,
              status: {
                notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
              },
            },
          },
          _sum: {
            vendorPayout: true,
          },
        }),
        this.prisma.orderItem.aggregate({
          where: {
            vendorId,
            order: {
              paymentStatus: PaymentStatus.PAID,
              status: {
                notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
              },
              createdAt: {
                gte: startOfThisMonth,
              },
            },
          },
          _sum: {
            vendorPayout: true,
          },
        }),
        this.prisma.orderItem.aggregate({
          where: {
            vendorId,
            order: {
              paymentStatus: PaymentStatus.PAID,
              status: {
                notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
              },
              createdAt: {
                gte: startOfLastMonth,
                lte: endOfLastMonth,
              },
            },
          },
          _sum: {
            vendorPayout: true,
          },
        }),
        this.prisma.orderItem.aggregate({
          where: {
            vendorId,
            order: {
              paymentStatus: PaymentStatus.PAID,
              status: OrderStatus.DELIVERED,
            },
          },
          _sum: {
            vendorPayout: true,
          },
        }),
        this.prisma.payout.aggregate({
          where: {
            vendorId,
            status: 'COMPLETED',
          },
          _sum: {
            amount: true,
          },
        }),
        this.prisma.orderItem.aggregate({
          where: {
            vendorId,
            order: {
              paymentStatus: PaymentStatus.PAID,
              status: {
                notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
              },
            },
          },
          _count: {
            id: true,
          },
          _sum: {
            vendorPayout: true,
          },
        }),
      ]);

    const total = totalRevenue._sum.vendorPayout || 0;
    const thisMonth = thisMonthRevenue._sum.vendorPayout || 0;
    const lastMonth = lastMonthRevenue._sum.vendorPayout || 0;
    const pending = (pendingPayouts._sum.vendorPayout || 0) - (totalPayouts._sum.amount || 0);
    const payout = totalPayouts._sum.amount || 0;
    const orderCount = orderStats._count.id || 0;
    const averageOrderValue = orderCount > 0 ? total / orderCount : 0;

    const growth = lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth) * 100 : 0;

    return {
      total,
      thisMonth,
      lastMonth,
      growth: Math.round(growth * 100) / 100,
      pendingPayout: Math.max(0, pending),
      totalPayout: payout,
      averageOrderValue: Math.round(averageOrderValue * 100) / 100,
    };
  }

  /**
   * Get order metrics for vendor
   */
  async getOrderMetrics(vendorId: string): Promise<OrderMetrics> {
    const now = new Date();
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const orderItemsWithOrders = await this.prisma.orderItem.findMany({
      where: { vendorId },
      select: {
        orderId: true,
        order: {
          select: {
            id: true,
            status: true,
            createdAt: true,
          },
        },
      },
    });

    const uniqueOrders = new Map();
    orderItemsWithOrders.forEach((item) => {
      if (!uniqueOrders.has(item.orderId)) {
        uniqueOrders.set(item.orderId, item.order);
      }
    });

    const orders = Array.from(uniqueOrders.values());
    const total = orders.length;
    const pending = orders.filter((o) => o.status === OrderStatus.PENDING).length;
    const processing = orders.filter((o) => o.status === OrderStatus.PROCESSING).length;
    const shipped = orders.filter((o) => o.status === OrderStatus.SHIPPED).length;
    const delivered = orders.filter((o) => o.status === OrderStatus.DELIVERED).length;
    const cancelled = orders.filter(
      (o) => o.status === OrderStatus.CANCELLED || o.status === OrderStatus.REFUNDED,
    ).length;

    const thisMonth = orders.filter((o) => o.createdAt >= startOfThisMonth).length;
    const lastMonth = orders.filter(
      (o) => o.createdAt >= startOfLastMonth && o.createdAt <= endOfLastMonth,
    ).length;

    const growth = lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth) * 100 : 0;

    return {
      total,
      pending,
      processing,
      shipped,
      delivered,
      cancelled,
      thisMonth,
      lastMonth,
      growth: Math.round(growth * 100) / 100,
    };
  }

  /**
   * Get product metrics for vendor
   */
  async getProductMetrics(vendorId: string): Promise<ProductMetrics> {
    const [
      totalProducts,
      activeProducts,
      draftProducts,
      outOfStock,
      lowStockProducts,
      viewStats,
      salesStats,
    ] = await Promise.all([
      this.prisma.product.count({
        where: { vendorId, deletedAt: null },
      }),
      this.prisma.product.count({
        where: { vendorId, status: ProductStatus.ACTIVE, deletedAt: null },
      }),
      this.prisma.product.count({
        where: { vendorId, status: ProductStatus.DRAFT, deletedAt: null },
      }),
      this.prisma.product.count({
        where: { vendorId, status: ProductStatus.OUT_OF_STOCK, deletedAt: null },
      }),
      this.prisma.product.count({
        where: {
          vendorId,
          stock: { lte: 10 },
          status: ProductStatus.ACTIVE,
          deletedAt: null,
        },
      }),
      this.prisma.product.aggregate({
        where: { vendorId, deletedAt: null },
        _sum: { viewCount: true },
      }),
      this.prisma.product.aggregate({
        where: { vendorId, deletedAt: null },
        _sum: { totalSales: true },
      }),
    ]);

    const totalViews = viewStats._sum.viewCount || 0;
    const totalSales = salesStats._sum.totalSales || 0;
    const conversionRate = totalViews > 0 ? (totalSales / totalViews) * 100 : 0;

    return {
      total: totalProducts,
      active: activeProducts,
      draft: draftProducts,
      outOfStock,
      lowStock: lowStockProducts,
      totalViews,
      totalSales,
      conversionRate: Math.round(conversionRate * 100) / 100,
    };
  }

  /**
   * Get customer metrics for vendor
   */
  async getCustomerMetrics(vendorId: string): Promise<CustomerMetrics> {
    const orderItems = await this.prisma.orderItem.findMany({
      where: {
        vendorId,
        order: {
          paymentStatus: PaymentStatus.PAID,
          status: {
            notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
          },
        },
      },
      select: {
        order: {
          select: {
            userId: true,
            total: true,
          },
        },
        vendorPayout: true,
      },
    });

    const customerOrders = new Map<string, { count: number; revenue: number }>();

    orderItems.forEach((item) => {
      const userId = item.order.userId;
      const existing = customerOrders.get(userId) || { count: 0, revenue: 0 };
      existing.count += 1;
      existing.revenue += item.vendorPayout;
      customerOrders.set(userId, existing);
    });

    const total = customerOrders.size;
    const returning = Array.from(customerOrders.values()).filter((c) => c.count > 1).length;
    const newCustomers = total - returning;
    const totalRevenue = Array.from(customerOrders.values()).reduce((sum, c) => sum + c.revenue, 0);
    const averageLifetimeValue = total > 0 ? totalRevenue / total : 0;

    return {
      total,
      returning,
      new: newCustomers,
      averageLifetimeValue: Math.round(averageLifetimeValue * 100) / 100,
    };
  }

  /**
   * Get sales chart data for a time period
   */
  async getSalesChartData(
    vendorId: string,
    startDate: Date,
    endDate: Date,
    interval: 'day' | 'week' | 'month' = 'day',
  ): Promise<SalesChartData[]> {
    const orderItems = await this.prisma.orderItem.findMany({
      where: {
        vendorId,
        order: {
          paymentStatus: PaymentStatus.PAID,
          status: {
            notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
          },
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
        },
      },
      select: {
        order: {
          select: {
            id: true,
            createdAt: true,
          },
        },
        quantity: true,
        vendorPayout: true,
      },
    });

    const dataMap = new Map<string, { sales: number; orders: Set<string>; revenue: number }>();

    orderItems.forEach((item) => {
      const date = this.formatDateByInterval(item.order.createdAt, interval);
      const existing = dataMap.get(date) || { sales: 0, orders: new Set(), revenue: 0 };
      existing.sales += item.quantity;
      existing.orders.add(item.order.id);
      existing.revenue += item.vendorPayout;
      dataMap.set(date, existing);
    });

    const chartData: SalesChartData[] = Array.from(dataMap.entries())
      .map(([date, data]) => ({
        date,
        sales: data.sales,
        orders: data.orders.size,
        revenue: Math.round(data.revenue * 100) / 100,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return chartData;
  }

  /**
   * Get top selling products
   */
  async getTopProducts(vendorId: string, limit: number = 10): Promise<TopProduct[]> {
    const products = await this.prisma.product.findMany({
      where: {
        vendorId,
        deletedAt: null,
      },
      take: limit,
      orderBy: { totalSales: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        thumbnail: true,
        totalSales: true,
        stock: true,
        rating: true,
        price: true,
      },
    });

    const topProducts: TopProduct[] = await Promise.all(
      products.map(async (product) => {
        const revenueData = await this.prisma.orderItem.aggregate({
          where: {
            productId: product.id,
            vendorId,
            order: {
              paymentStatus: PaymentStatus.PAID,
              status: {
                notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
              },
            },
          },
          _sum: {
            vendorPayout: true,
          },
        });

        return {
          id: product.id,
          name: product.name,
          slug: product.slug,
          image: product.thumbnail,
          totalSales: product.totalSales,
          revenue: Math.round((revenueData._sum.vendorPayout || 0) * 100) / 100,
          stock: product.stock,
          rating: product.rating,
        };
      }),
    );

    return topProducts;
  }

  /**
   * Get recent orders for vendor
   */
  async getRecentOrders(vendorId: string, limit: number = 10): Promise<RecentOrder[]> {
    const orderItems = await this.prisma.orderItem.findMany({
      where: { vendorId },
      select: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            total: true,
            status: true,
            paymentStatus: true,
            createdAt: true,
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            items: {
              select: {
                id: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit * 3,
    });

    const uniqueOrdersMap = new Map();
    orderItems.forEach((item) => {
      if (!uniqueOrdersMap.has(item.order.id)) {
        uniqueOrdersMap.set(item.order.id, item.order);
      }
    });

    const recentOrders: RecentOrder[] = Array.from(uniqueOrdersMap.values())
      .slice(0, limit)
      .map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        customerName: `${order.user.firstName} ${order.user.lastName}`,
        customerEmail: order.user.email,
        total: order.total,
        status: order.status,
        paymentStatus: order.paymentStatus,
        itemCount: order.items.length,
        createdAt: order.createdAt,
      }));

    return recentOrders;
  }

  /**
   * Get category performance
   */
  async getCategoryPerformance(vendorId: string): Promise<CategoryPerformance[]> {
    const products = await this.prisma.product.findMany({
      where: {
        vendorId,
        deletedAt: null,
      },
      select: {
        id: true,
        categoryId: true,
        totalSales: true,
        rating: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const categoryMap = new Map<
      string,
      { categoryName: string; productCount: number; totalSales: number; ratings: number[] }
    >();

    products.forEach((product) => {
      const existing = categoryMap.get(product.categoryId) || {
        categoryName: product.category.name,
        productCount: 0,
        totalSales: 0,
        ratings: [],
      };
      existing.productCount += 1;
      existing.totalSales += product.totalSales;
      if (product.rating > 0) {
        existing.ratings.push(product.rating);
      }
      categoryMap.set(product.categoryId, existing);
    });

    const performance: CategoryPerformance[] = await Promise.all(
      Array.from(categoryMap.entries()).map(async ([categoryId, data]) => {
        const revenueData = await this.prisma.orderItem.aggregate({
          where: {
            vendorId,
            product: {
              categoryId,
            },
            order: {
              paymentStatus: PaymentStatus.PAID,
              status: {
                notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
              },
            },
          },
          _sum: {
            vendorPayout: true,
          },
        });

        const averageRating =
          data.ratings.length > 0
            ? data.ratings.reduce((sum, r) => sum + r, 0) / data.ratings.length
            : 0;

        return {
          categoryId,
          categoryName: data.categoryName,
          productCount: data.productCount,
          totalSales: data.totalSales,
          revenue: Math.round((revenueData._sum.vendorPayout || 0) * 100) / 100,
          averageRating: Math.round(averageRating * 100) / 100,
        };
      }),
    );

    return performance.sort((a, b) => b.revenue - a.revenue);
  }

  /**
   * Get inventory alerts (low stock and out of stock)
   */
  async getInventoryAlerts(vendorId: string): Promise<InventoryAlert[]> {
    const products = await this.prisma.product.findMany({
      where: {
        vendorId,
        deletedAt: null,
        OR: [
          { status: ProductStatus.OUT_OF_STOCK },
          {
            status: ProductStatus.ACTIVE,
            stock: { lte: 10 },
          },
        ],
      },
      select: {
        id: true,
        name: true,
        slug: true,
        stock: true,
        status: true,
      },
      orderBy: {
        stock: 'asc',
      },
    });

    const alerts: InventoryAlert[] = products.map((product) => ({
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      currentStock: product.stock,
      lowStockThreshold: 10,
      status: product.status,
    }));

    const variants = await this.prisma.productVariant.findMany({
      where: {
        product: {
          vendorId,
          deletedAt: null,
        },
        OR: [
          { isAvailable: false },
          {
            isAvailable: true,
            stock: { lte: this.prisma.productVariant.fields.lowStockThreshold },
          },
        ],
      },
      select: {
        id: true,
        name: true,
        stock: true,
        lowStockThreshold: true,
        isAvailable: true,
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            status: true,
          },
        },
      },
      orderBy: {
        stock: 'asc',
      },
    });

    const variantAlerts: InventoryAlert[] = variants.map((variant) => ({
      productId: variant.product.id,
      productName: variant.product.name,
      productSlug: variant.product.slug,
      currentStock: variant.stock,
      lowStockThreshold: variant.lowStockThreshold,
      status: variant.product.status,
      variantId: variant.id,
      variantName: variant.name,
    }));

    return [...alerts, ...variantAlerts].sort((a, b) => a.currentStock - b.currentStock);
  }

  /**
   * Get performance comparison with previous period
   */
  async getPerformanceComparison(
    vendorId: string,
    currentStart: Date,
    currentEnd: Date,
    previousStart: Date,
    previousEnd: Date,
  ) {
    const [currentData, previousData] = await Promise.all([
      this.getPeriodData(vendorId, currentStart, currentEnd),
      this.getPeriodData(vendorId, previousStart, previousEnd),
    ]);

    return {
      current: currentData,
      previous: previousData,
      comparison: {
        revenueGrowth: this.calculateGrowth(currentData.revenue, previousData.revenue),
        ordersGrowth: this.calculateGrowth(currentData.orders, previousData.orders),
        customersGrowth: this.calculateGrowth(currentData.customers, previousData.customers),
        averageOrderValueGrowth: this.calculateGrowth(
          currentData.averageOrderValue,
          previousData.averageOrderValue,
        ),
      },
    };
  }

  /**
   * Helper: Get data for a specific period
   */
  private async getPeriodData(vendorId: string, startDate: Date, endDate: Date) {
    const orderItems = await this.prisma.orderItem.findMany({
      where: {
        vendorId,
        order: {
          paymentStatus: PaymentStatus.PAID,
          status: {
            notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
          },
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
        },
      },
      select: {
        order: {
          select: {
            id: true,
            userId: true,
          },
        },
        vendorPayout: true,
      },
    });

    const uniqueOrders = new Set(orderItems.map((item) => item.order.id));
    const uniqueCustomers = new Set(orderItems.map((item) => item.order.userId));
    const totalRevenue = orderItems.reduce((sum, item) => sum + item.vendorPayout, 0);

    return {
      revenue: Math.round(totalRevenue * 100) / 100,
      orders: uniqueOrders.size,
      customers: uniqueCustomers.size,
      averageOrderValue:
        uniqueOrders.size > 0 ? Math.round((totalRevenue / uniqueOrders.size) * 100) / 100 : 0,
    };
  }

  /**
   * Helper: Calculate growth percentage
   */
  private calculateGrowth(current: number, previous: number): number {
    if (previous === 0) {
      return current > 0 ? 100 : 0;
    }
    return Math.round(((current - previous) / previous) * 100 * 100) / 100;
  }

  /**
   * Helper: Format date by interval
   */
  private formatDateByInterval(date: Date, interval: 'day' | 'week' | 'month'): string {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');

    switch (interval) {
      case 'day':
        return `${year}-${month}-${day}`;
      case 'week':
        const weekStart = new Date(d.setDate(d.getDate() - d.getDay()));
        const weekYear = weekStart.getFullYear();
        const weekMonth = String(weekStart.getMonth() + 1).padStart(2, '0');
        const weekDay = String(weekStart.getDate()).padStart(2, '0');
        return `${weekYear}-${weekMonth}-${weekDay}`;
      case 'month':
        return `${year}-${month}`;
      default:
        return `${year}-${month}-${day}`;
    }
  }
}
