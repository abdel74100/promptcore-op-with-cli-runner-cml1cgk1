import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

export enum InventoryMovementType {
  PURCHASE = 'PURCHASE', // Stock received from supplier
  SALE = 'SALE', // Stock sold to customer
  RETURN = 'RETURN', // Customer return
  ADJUSTMENT = 'ADJUSTMENT', // Manual adjustment
  DAMAGE = 'DAMAGE', // Damaged/lost stock
  TRANSFER = 'TRANSFER', // Transfer between locations
  RECOUNT = 'RECOUNT', // Physical inventory count
}

export enum InventoryMovementReason {
  ORDER_PLACED = 'ORDER_PLACED',
  ORDER_CANCELLED = 'ORDER_CANCELLED',
  ORDER_RETURNED = 'ORDER_RETURNED',
  RESTOCK = 'RESTOCK',
  DAMAGED = 'DAMAGED',
  LOST = 'LOST',
  EXPIRED = 'EXPIRED',
  MANUAL_ADJUSTMENT = 'MANUAL_ADJUSTMENT',
  INITIAL_STOCK = 'INITIAL_STOCK',
  STOCK_COUNT = 'STOCK_COUNT',
  VENDOR_CORRECTION = 'VENDOR_CORRECTION',
}

/**
 * Service for tracking all inventory movements and stock changes
 * Maintains audit trail of all stock changes
 */
@Injectable()
export class InventoryMovementService {
  private readonly logger = new Logger(InventoryMovementService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Record an inventory movement
   */
  async recordMovement(data: {
    productId: string;
    variantId?: string;
    type: InventoryMovementType;
    reason: InventoryMovementReason;
    quantity: number;
    previousStock: number;
    newStock: number;
    userId: string;
    orderId?: string;
    notes?: string;
    metadata?: any;
  }) {
    const movement = await this.prisma.$executeRawUnsafe(
      `
      INSERT INTO inventory_movements (
        id, product_id, variant_id, type, reason, quantity,
        previous_stock, new_stock, user_id, order_id, notes, metadata, created_at
      )
      VALUES (
        gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW()
      )
      RETURNING *
      `,
      data.productId,
      data.variantId || null,
      data.type,
      data.reason,
      data.quantity,
      data.previousStock,
      data.newStock,
      data.userId,
      data.orderId || null,
      data.notes || null,
      data.metadata ? JSON.stringify(data.metadata) : null,
    );

    this.logger.log(
      `Inventory movement recorded: Product ${data.productId}, Type: ${data.type}, Quantity: ${data.quantity}, Reason: ${data.reason}`,
    );

    return movement;
  }

  /**
   * Get inventory movements for a product
   */
  async getProductMovements(
    productId: string,
    options?: {
      variantId?: string;
      limit?: number;
      offset?: number;
      startDate?: Date;
      endDate?: Date;
      type?: InventoryMovementType;
    },
  ) {
    const where: any = {
      product_id: productId,
    };

    if (options?.variantId) {
      where.variant_id = options.variantId;
    }

    if (options?.type) {
      where.type = options.type;
    }

    let dateFilter = '';
    if (options?.startDate) {
      dateFilter += ` AND created_at >= '${options.startDate.toISOString()}'`;
    }
    if (options?.endDate) {
      dateFilter += ` AND created_at <= '${options.endDate.toISOString()}'`;
    }

    const movements = await this.prisma.$queryRawUnsafe(
      `
      SELECT 
        im.*,
        u.email as user_email,
        u.first_name || ' ' || u.last_name as user_name
      FROM inventory_movements im
      LEFT JOIN users u ON im.user_id = u.id
      WHERE im.product_id = $1
        ${options?.variantId ? 'AND im.variant_id = $2' : ''}
        ${options?.type ? `AND im.type = '${options.type}'` : ''}
        ${dateFilter}
      ORDER BY im.created_at DESC
      LIMIT ${options?.limit || 100}
      OFFSET ${options?.offset || 0}
      `,
      productId,
      options?.variantId || null,
    );

    return movements;
  }

  /**
   * Get inventory movement summary/statistics
   */
  async getMovementSummary(
    productId: string,
    variantId?: string,
    startDate?: Date,
    endDate?: Date,
  ) {
    const dateFilter = [];
    const params: any[] = [productId];
    let paramIndex = 2;

    if (variantId) {
      params.push(variantId);
      paramIndex++;
    }

    if (startDate) {
      dateFilter.push(`created_at >= $${paramIndex}`);
      params.push(startDate.toISOString());
      paramIndex++;
    }

    if (endDate) {
      dateFilter.push(`created_at <= $${paramIndex}`);
      params.push(endDate.toISOString());
      paramIndex++;
    }

    const whereClause = `
      WHERE product_id = $1
      ${variantId ? 'AND variant_id = $2' : ''}
      ${dateFilter.length > 0 ? 'AND ' + dateFilter.join(' AND ') : ''}
    `;

    const summary = await this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT 
        type,
        reason,
        COUNT(*) as movement_count,
        SUM(quantity) as total_quantity,
        AVG(quantity) as avg_quantity,
        MIN(created_at) as first_movement,
        MAX(created_at) as last_movement
      FROM inventory_movements
      ${whereClause}
      GROUP BY type, reason
      ORDER BY movement_count DESC
      `,
      ...params,
    );

    const totalIn = summary
      .filter(s => ['PURCHASE', 'RETURN', 'ADJUSTMENT'].includes(s.type) && s.total_quantity > 0)
      .reduce((sum, s) => sum + Number(s.total_quantity), 0);

    const totalOut = summary
      .filter(s => ['SALE', 'DAMAGE', 'ADJUSTMENT'].includes(s.type) && s.total_quantity < 0)
      .reduce((sum, s) => sum + Math.abs(Number(s.total_quantity)), 0);

    return {
      movements: summary,
      totals: {
        totalIn,
        totalOut,
        netChange: totalIn - totalOut,
      },
    };
  }

  /**
   * Get low stock products for a vendor
   */
  async getLowStockProducts(vendorId: string) {
    const products = await this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT 
        p.id,
        p.name,
        p.sku,
        p.stock,
        p.low_stock_alert,
        p.status,
        p.track_inventory,
        (p.stock - p.low_stock_alert) as stock_difference,
        COUNT(DISTINCT pv.id) as variant_count,
        SUM(CASE WHEN pv.stock <= pv.low_stock_threshold THEN 1 ELSE 0 END) as low_stock_variants
      FROM products p
      LEFT JOIN product_variants pv ON p.id = pv.product_id
      WHERE p.vendor_id = $1
        AND p.deleted_at IS NULL
        AND p.track_inventory = true
        AND (
          p.stock <= p.low_stock_alert
          OR EXISTS (
            SELECT 1 FROM product_variants
            WHERE product_id = p.id
              AND stock <= low_stock_threshold
          )
        )
      GROUP BY p.id, p.name, p.sku, p.stock, p.low_stock_alert, p.status, p.track_inventory
      ORDER BY stock_difference ASC
      `,
      vendorId,
    );

    return products;
  }

  /**
   * Get out of stock products for a vendor
   */
  async getOutOfStockProducts(vendorId: string) {
    const products = await this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT 
        p.id,
        p.name,
        p.sku,
        p.stock,
        p.status,
        p.track_inventory,
        COUNT(DISTINCT pv.id) as variant_count,
        SUM(CASE WHEN pv.stock = 0 THEN 1 ELSE 0 END) as out_of_stock_variants,
        (
          SELECT created_at 
          FROM inventory_movements 
          WHERE product_id = p.id 
            AND new_stock = 0 
          ORDER BY created_at DESC 
          LIMIT 1
        ) as stock_depleted_at
      FROM products p
      LEFT JOIN product_variants pv ON p.id = pv.product_id
      WHERE p.vendor_id = $1
        AND p.deleted_at IS NULL
        AND p.track_inventory = true
        AND (
          p.stock = 0
          OR EXISTS (
            SELECT 1 FROM product_variants
            WHERE product_id = p.id
              AND stock = 0
          )
        )
      GROUP BY p.id, p.name, p.sku, p.stock, p.status, p.track_inventory
      ORDER BY p.updated_at DESC
      `,
      vendorId,
    );

    return products;
  }

  /**
   * Get inventory value for a vendor
   */
  async getInventoryValue(vendorId: string) {
    const result = await this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT 
        COUNT(DISTINCT p.id) as total_products,
        SUM(p.stock) as total_units,
        SUM(p.stock * COALESCE(p.cost, p.price)) as total_cost_value,
        SUM(p.stock * p.price) as total_retail_value,
        SUM(CASE WHEN p.stock > 0 THEN 1 ELSE 0 END) as in_stock_products,
        SUM(CASE WHEN p.stock = 0 THEN 1 ELSE 0 END) as out_of_stock_products,
        SUM(CASE WHEN p.stock <= p.low_stock_alert THEN 1 ELSE 0 END) as low_stock_products
      FROM products p
      WHERE p.vendor_id = $1
        AND p.deleted_at IS NULL
        AND p.track_inventory = true
      `,
      vendorId,
    );

    return result[0] || {
      total_products: 0,
      total_units: 0,
      total_cost_value: 0,
      total_retail_value: 0,
      in_stock_products: 0,
      out_of_stock_products: 0,
      low_stock_products: 0,
    };
  }

  /**
   * Get inventory turnover rate for a product
   */
  async getInventoryTurnover(productId: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const result = await this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT 
        p.id,
        p.name,
        p.stock as current_stock,
        COALESCE(sales.total_sold, 0) as total_sold,
        COALESCE(sales.total_sold, 0) / NULLIF(p.stock + COALESCE(sales.total_sold, 0), 0) * 100 as turnover_rate,
        COALESCE(sales.total_sold, 0) / $2 as daily_avg_sales
      FROM products p
      LEFT JOIN (
        SELECT 
          product_id,
          SUM(ABS(quantity)) as total_sold
        FROM inventory_movements
        WHERE type = 'SALE'
          AND created_at >= $3
        GROUP BY product_id
      ) sales ON p.id = sales.product_id
      WHERE p.id = $1
        AND p.deleted_at IS NULL
      `,
      productId,
      days,
      startDate.toISOString(),
    );

    return result[0];
  }
}
