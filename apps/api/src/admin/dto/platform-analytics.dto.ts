import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsDate, IsEnum } from 'class-validator';

export class PlatformAnalyticsDto {
  @ApiProperty({ description: 'Total revenue' })
  totalRevenue: number;

  @ApiProperty({ description: 'Total orders' })
  totalOrders: number;

  @ApiProperty({ description: 'Total commission earned' })
  totalCommission: number;

  @ApiProperty({ description: 'Active vendors' })
  activeVendors: number;

  @ApiProperty({ description: 'Active products' })
  activeProducts: number;

  @ApiProperty({ description: 'Active customers' })
  activeCustomers: number;

  @ApiProperty({ description: 'Average order value' })
  averageOrderValue: number;

  @ApiProperty({ description: 'Conversion rate' })
  conversionRate: number;

  @ApiProperty({ description: 'Revenue by period' })
  revenueByPeriod: Array<{
    period: string;
    revenue: number;
    orders: number;
    commission: number;
  }>;

  @ApiProperty({ description: 'Top performing vendors' })
  topVendors: Array<{
    id: string;
    businessName: string;
    revenue: number;
    orders: number;
    commission: number;
  }>;

  @ApiProperty({ description: 'Top performing products' })
  topProducts: Array<{
    id: string;
    name: string;
    revenue: number;
    sales: number;
  }>;

  @ApiProperty({ description: 'Category performance' })
  categoryPerformance: Array<{
    id: string;
    name: string;
    revenue: number;
    products: number;
    sales: number;
  }>;
}

export class RevenueAnalyticsDto {
  @ApiProperty({ description: 'Total revenue' })
  totalRevenue: number;

  @ApiProperty({ description: 'Total commission' })
  totalCommission: number;

  @ApiProperty({ description: 'Vendor payout' })
  vendorPayout: number;

  @ApiProperty({ description: 'Refunded amount' })
  refundedAmount: number;

  @ApiProperty({ description: 'Revenue growth' })
  revenueGrowth: number;

  @ApiProperty({ description: 'Daily revenue breakdown' })
  dailyRevenue: Array<{
    date: string;
    revenue: number;
    commission: number;
    orders: number;
  }>;

  @ApiProperty({ description: 'Revenue by payment method' })
  revenueByPaymentMethod: Array<{
    method: string;
    revenue: number;
    percentage: number;
  }>;

  @ApiProperty({ description: 'Revenue by vendor tier' })
  revenueByVendorTier: Array<{
    tier: string;
    revenue: number;
    vendors: number;
  }>;
}

export class QueryAnalyticsDto {
  @ApiPropertyOptional({ description: 'Start date' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @ApiPropertyOptional({ description: 'End date' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date;

  @ApiPropertyOptional({
    description: 'Period for grouping',
    enum: ['day', 'week', 'month', 'year'],
    default: 'month',
  })
  @IsOptional()
  @IsEnum(['day', 'week', 'month', 'year'])
  period?: 'day' | 'week' | 'month' | 'year';
}
