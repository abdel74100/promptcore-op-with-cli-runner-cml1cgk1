import { IsOptional, IsEnum, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum AnalyticsPeriod {
  TODAY = 'today',
  YESTERDAY = 'yesterday',
  LAST_7_DAYS = 'last_7_days',
  LAST_30_DAYS = 'last_30_days',
  LAST_90_DAYS = 'last_90_days',
  THIS_MONTH = 'this_month',
  LAST_MONTH = 'last_month',
  THIS_YEAR = 'this_year',
  CUSTOM = 'custom',
}

export class AnalyticsQueryDto {
  @ApiPropertyOptional({ enum: AnalyticsPeriod, default: AnalyticsPeriod.LAST_30_DAYS })
  @IsOptional()
  @IsEnum(AnalyticsPeriod)
  period?: AnalyticsPeriod = AnalyticsPeriod.LAST_30_DAYS;

  @ApiPropertyOptional({ description: 'Start date for custom period (ISO 8601)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for custom period (ISO 8601)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class DashboardOverviewDto {
  @ApiProperty({ description: 'Total revenue for the period' })
  totalRevenue: number;

  @ApiProperty({ description: 'Revenue change compared to previous period' })
  revenueChange: number;

  @ApiProperty({ description: 'Total number of orders' })
  totalOrders: number;

  @ApiProperty({ description: 'Orders change compared to previous period' })
  ordersChange: number;

  @ApiProperty({ description: 'Total number of products' })
  totalProducts: number;

  @ApiProperty({ description: 'Number of active products' })
  activeProducts: number;

  @ApiProperty({ description: 'Average order value' })
  averageOrderValue: number;

  @ApiProperty({ description: 'Average order value change compared to previous period' })
  aovChange: number;

  @ApiProperty({ description: 'Conversion rate percentage' })
  conversionRate: number;

  @ApiProperty({ description: 'Conversion rate change compared to previous period' })
  conversionChange: number;

  @ApiProperty({ description: 'Number of pending orders' })
  pendingOrders: number;

  @ApiProperty({ description: 'Number of products with low stock' })
  lowStockProducts: number;

  @ApiProperty({ description: 'Vendor rating' })
  rating: number;

  @ApiProperty({ description: 'Total number of reviews' })
  totalReviews: number;
}

export class RevenueDataPointDto {
  @ApiProperty({ description: 'Date label' })
  date: string;

  @ApiProperty({ description: 'Revenue amount' })
  revenue: number;

  @ApiProperty({ description: 'Number of orders' })
  orders: number;
}

export class RevenueChartDto {
  @ApiProperty({ type: [RevenueDataPointDto], description: 'Revenue data over time' })
  data: RevenueDataPointDto[];

  @ApiProperty({ description: 'Total revenue for period' })
  totalRevenue: number;

  @ApiProperty({ description: 'Average daily revenue' })
  averageDailyRevenue: number;

  @ApiProperty({ description: 'Peak revenue day' })
  peakDay: string;

  @ApiProperty({ description: 'Peak revenue amount' })
  peakAmount: number;
}

export class OrdersBreakdownDto {
  @ApiProperty({ description: 'Number of pending orders' })
  pending: number;

  @ApiProperty({ description: 'Number of processing orders' })
  processing: number;

  @ApiProperty({ description: 'Number of shipped orders' })
  shipped: number;

  @ApiProperty({ description: 'Number of delivered orders' })
  delivered: number;

  @ApiProperty({ description: 'Number of cancelled orders' })
  cancelled: number;

  @ApiProperty({ description: 'Number of refunded orders' })
  refunded: number;

  @ApiProperty({ description: 'Total orders' })
  total: number;
}

export class TopProductDto {
  @ApiProperty({ description: 'Product ID' })
  id: string;

  @ApiProperty({ description: 'Product name' })
  name: string;

  @ApiProperty({ description: 'Product slug' })
  slug: string;

  @ApiProperty({ description: 'Product image URL' })
  image: string | null;

  @ApiProperty({ description: 'Number of units sold' })
  unitsSold: number;

  @ApiProperty({ description: 'Total revenue from product' })
  revenue: number;

  @ApiProperty({ description: 'Number of orders containing this product' })
  orderCount: number;

  @ApiProperty({ description: 'Product rating' })
  rating: number;

  @ApiProperty({ description: 'Current stock level' })
  stock: number;
}

export class TopProductsDto {
  @ApiProperty({ type: [TopProductDto], description: 'Top selling products by revenue' })
  byRevenue: TopProductDto[];

  @ApiProperty({ type: [TopProductDto], description: 'Top selling products by units sold' })
  byUnits: TopProductDto[];
}

export class CategoryPerformanceDto {
  @ApiProperty({ description: 'Category ID' })
  categoryId: string;

  @ApiProperty({ description: 'Category name' })
  categoryName: string;

  @ApiProperty({ description: 'Number of products in category' })
  productCount: number;

  @ApiProperty({ description: 'Total revenue from category' })
  revenue: number;

  @ApiProperty({ description: 'Number of orders' })
  orderCount: number;

  @ApiProperty({ description: 'Percentage of total revenue' })
  revenuePercentage: number;
}

export class RecentOrderDto {
  @ApiProperty({ description: 'Order ID' })
  id: string;

  @ApiProperty({ description: 'Order number' })
  orderNumber: string;

  @ApiProperty({ description: 'Customer name' })
  customerName: string;

  @ApiProperty({ description: 'Order total' })
  total: number;

  @ApiProperty({ description: 'Order status' })
  status: string;

  @ApiProperty({ description: 'Payment status' })
  paymentStatus: string;

  @ApiProperty({ description: 'Created timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Number of items in order' })
  itemCount: number;
}

export class ProductStockAlertDto {
  @ApiProperty({ description: 'Product ID' })
  id: string;

  @ApiProperty({ description: 'Product name' })
  name: string;

  @ApiProperty({ description: 'Product slug' })
  slug: string;

  @ApiProperty({ description: 'Product image' })
  image: string | null;

  @ApiProperty({ description: 'Current stock' })
  stock: number;

  @ApiProperty({ description: 'Low stock threshold' })
  lowStockThreshold: number;

  @ApiProperty({ description: 'Product status' })
  status: string;

  @ApiProperty({ description: 'SKU' })
  sku: string | null;
}

export class PayoutSummaryDto {
  @ApiProperty({ description: 'Total earnings (before commission)' })
  totalEarnings: number;

  @ApiProperty({ description: 'Platform commission amount' })
  totalCommission: number;

  @ApiProperty({ description: 'Net payout amount' })
  netPayout: number;

  @ApiProperty({ description: 'Pending payout amount' })
  pendingPayout: number;

  @ApiProperty({ description: 'Paid out amount' })
  paidOut: number;

  @ApiProperty({ description: 'Next payout date' })
  nextPayoutDate: Date | null;

  @ApiProperty({ description: 'Last payout date' })
  lastPayoutDate: Date | null;

  @ApiProperty({ description: 'Last payout amount' })
  lastPayoutAmount: number;
}

export class CustomerInsightsDto {
  @ApiProperty({ description: 'Total unique customers' })
  totalCustomers: number;

  @ApiProperty({ description: 'New customers in period' })
  newCustomers: number;

  @ApiProperty({ description: 'Returning customers in period' })
  returningCustomers: number;

  @ApiProperty({ description: 'Average customer lifetime value' })
  averageLifetimeValue: number;

  @ApiProperty({ description: 'Average orders per customer' })
  averageOrdersPerCustomer: number;
}

export class VendorAnalyticsDashboardDto {
  @ApiProperty({ description: 'Overview metrics' })
  overview: DashboardOverviewDto;

  @ApiProperty({ description: 'Revenue chart data' })
  revenueChart: RevenueChartDto;

  @ApiProperty({ description: 'Orders breakdown by status' })
  ordersBreakdown: OrdersBreakdownDto;

  @ApiProperty({ description: 'Top performing products' })
  topProducts: TopProductsDto;

  @ApiProperty({ description: 'Category performance' })
  categoryPerformance: CategoryPerformanceDto[];

  @ApiProperty({ description: 'Recent orders' })
  recentOrders: RecentOrderDto[];

  @ApiProperty({ description: 'Low stock alerts' })
  stockAlerts: ProductStockAlertDto[];

  @ApiProperty({ description: 'Payout summary' })
  payoutSummary: PayoutSummaryDto;

  @ApiProperty({ description: 'Customer insights' })
  customerInsights: CustomerInsightsDto;

  @ApiProperty({ description: 'Analytics period' })
  period: {
    startDate: Date;
    endDate: Date;
    label: string;
  };
}
