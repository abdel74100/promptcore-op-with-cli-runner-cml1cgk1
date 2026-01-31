import { ApiProperty } from '@nestjs/swagger';

export class AdminDashboardStatsDto {
  @ApiProperty({ example: 1250, description: 'Total number of users' })
  totalUsers: number;

  @ApiProperty({ example: 150, description: 'Total number of vendors' })
  totalVendors: number;

  @ApiProperty({ example: 45, description: 'Vendors pending approval' })
  pendingVendors: number;

  @ApiProperty({ example: 3500, description: 'Total number of products' })
  totalProducts: number;

  @ApiProperty({ example: 28, description: 'Products pending approval' })
  pendingProducts: number;

  @ApiProperty({ example: 8920, description: 'Total number of orders' })
  totalOrders: number;

  @ApiProperty({ example: 52, description: 'Orders pending processing' })
  pendingOrders: number;

  @ApiProperty({ example: 245600.50, description: 'Total revenue' })
  totalRevenue: number;

  @ApiProperty({ example: 12340.25, description: 'Platform commission earned' })
  platformCommission: number;

  @ApiProperty({ example: 156, description: 'Total reviews pending moderation' })
  pendingReviews: number;

  @ApiProperty({ example: 5, description: 'Flagged products requiring attention' })
  flaggedProducts: number;

  @ApiProperty({ example: 12, description: 'Suspended vendors' })
  suspendedVendors: number;

  @ApiProperty({ example: 3, description: 'Suspended users' })
  suspendedUsers: number;

  @ApiProperty({
    example: {
      newUsers: 45,
      newVendors: 8,
      newProducts: 120,
      newOrders: 235,
      revenue: 18500.75,
    },
    description: 'Statistics from the last 30 days',
  })
  last30Days: {
    newUsers: number;
    newVendors: number;
    newProducts: number;
    newOrders: number;
    revenue: number;
  };

  @ApiProperty({
    example: {
      newUsers: 8,
      newVendors: 2,
      newProducts: 24,
      newOrders: 58,
      revenue: 4200.50,
    },
    description: 'Statistics from the last 7 days',
  })
  last7Days: {
    newUsers: number;
    newVendors: number;
    newProducts: number;
    newOrders: number;
    revenue: number;
  };
}
