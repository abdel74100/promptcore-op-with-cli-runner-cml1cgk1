import { OrderStatus, PaymentStatus, UserRole } from '@prisma/client';

export interface OrderStatusValidationContext {
  currentStatus: OrderStatus;
  newStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  userRole: UserRole;
  hasPayment: boolean;
  hasShipment: boolean;
  isWithinCancellationWindow: boolean;
  itemsCount: number;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validates if a status transition is allowed based on context
 */
export class OrderStatusValidator {
  /**
   * Validate status transition
   */
  static validate(context: OrderStatusValidationContext): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check if transition is valid
    const transitionValidation = this.validateTransition(context);
    errors.push(...transitionValidation.errors);
    warnings.push(...transitionValidation.warnings);

    // Check payment requirements
    const paymentValidation = this.validatePaymentRequirements(context);
    errors.push(...paymentValidation.errors);
    warnings.push(...paymentValidation.warnings);

    // Check role permissions
    const roleValidation = this.validateRolePermissions(context);
    errors.push(...roleValidation.errors);
    warnings.push(...roleValidation.warnings);

    // Check business rules
    const businessValidation = this.validateBusinessRules(context);
    errors.push(...businessValidation.errors);
    warnings.push(...businessValidation.warnings);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate the transition itself
   */
  private static validateTransition(
    context: OrderStatusValidationContext,
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const { currentStatus, newStatus } = context;

    // Cannot transition to same status
    if (currentStatus === newStatus) {
      errors.push('Order is already in the requested status');
      return { isValid: false, errors, warnings };
    }

    // Validate specific transition rules
    switch (newStatus) {
      case OrderStatus.PROCESSING:
        if (currentStatus !== OrderStatus.PENDING) {
          errors.push('Can only move to PROCESSING from PENDING status');
        }
        break;

      case OrderStatus.CONFIRMED:
        if (![OrderStatus.PENDING, OrderStatus.PROCESSING].includes(currentStatus)) {
          errors.push('Can only confirm orders in PENDING or PROCESSING status');
        }
        break;

      case OrderStatus.SHIPPED:
        if (![OrderStatus.CONFIRMED, OrderStatus.PROCESSING].includes(currentStatus)) {
          errors.push('Can only ship orders that are CONFIRMED or PROCESSING');
        }
        break;

      case OrderStatus.IN_TRANSIT:
        if (currentStatus !== OrderStatus.SHIPPED) {
          errors.push('Order must be SHIPPED before it can be IN_TRANSIT');
        }
        break;

      case OrderStatus.DELIVERED:
        if (![OrderStatus.SHIPPED, OrderStatus.IN_TRANSIT].includes(currentStatus)) {
          errors.push('Order must be SHIPPED or IN_TRANSIT to be marked as DELIVERED');
        }
        break;

      case OrderStatus.COMPLETED:
        if (currentStatus !== OrderStatus.DELIVERED) {
          errors.push('Order must be DELIVERED before it can be COMPLETED');
        }
        break;

      case OrderStatus.CANCELLED:
        // Can cancel from most statuses except completed/delivered
        if ([OrderStatus.COMPLETED, OrderStatus.DELIVERED, OrderStatus.REFUNDED].includes(currentStatus)) {
          errors.push(`Cannot cancel order in ${currentStatus} status`);
        }
        if ([OrderStatus.SHIPPED, OrderStatus.IN_TRANSIT].includes(currentStatus)) {
          warnings.push('Cancelling shipped orders may incur additional costs');
        }
        break;

      case OrderStatus.REFUNDED:
        if (![OrderStatus.CANCELLED, OrderStatus.DELIVERED, OrderStatus.COMPLETED].includes(currentStatus)) {
          errors.push('Can only refund CANCELLED, DELIVERED, or COMPLETED orders');
        }
        break;

      case OrderStatus.FAILED:
        if (currentStatus !== OrderStatus.PENDING) {
          errors.push('Can only mark PENDING orders as FAILED');
        }
        break;
    }

    return { isValid: errors.length === 0, errors, warnings };
  }

  /**
   * Validate payment requirements for status transition
   */
  private static validatePaymentRequirements(
    context: OrderStatusValidationContext,
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const { newStatus, paymentStatus, hasPayment } = context;

    // Statuses that require payment
    const requiresPayment = [
      OrderStatus.PROCESSING,
      OrderStatus.CONFIRMED,
      OrderStatus.SHIPPED,
      OrderStatus.IN_TRANSIT,
      OrderStatus.DELIVERED,
      OrderStatus.COMPLETED,
    ];

    if (requiresPayment.includes(newStatus)) {
      if (!hasPayment) {
        errors.push('Payment is required for this status transition');
      } else if (paymentStatus !== PaymentStatus.PAID) {
        errors.push(`Payment must be completed. Current payment status: ${paymentStatus}`);
      }
    }

    // Refund requires payment to have been made
    if (newStatus === OrderStatus.REFUNDED) {
      if (!hasPayment) {
        errors.push('Cannot refund an order without payment');
      }
      if (paymentStatus === PaymentStatus.REFUNDED) {
        errors.push('Order has already been refunded');
      }
      if (paymentStatus !== PaymentStatus.PAID && paymentStatus !== PaymentStatus.PARTIALLY_REFUNDED) {
        warnings.push('Payment status is not PAID, refund may not be applicable');
      }
    }

    return { isValid: errors.length === 0, errors, warnings };
  }

  /**
   * Validate role permissions for status transition
   */
  private static validateRolePermissions(
    context: OrderStatusValidationContext,
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const { newStatus, userRole, currentStatus } = context;

    // Customer permissions
    if (userRole === UserRole.CUSTOMER) {
      const allowedForCustomer = [OrderStatus.CANCELLED];
      
      if (!allowedForCustomer.includes(newStatus)) {
        errors.push('Customers can only cancel orders');
      }

      // Additional restrictions for customer cancellations
      if (newStatus === OrderStatus.CANCELLED) {
        if (![OrderStatus.PENDING, OrderStatus.PROCESSING].includes(currentStatus)) {
          errors.push('Customers can only cancel orders in PENDING or PROCESSING status');
        }
        if (!context.isWithinCancellationWindow) {
          errors.push('Order cancellation window has expired');
        }
      }
    }

    // Vendor permissions
    if (userRole === UserRole.VENDOR) {
      const allowedForVendor = [
        OrderStatus.PROCESSING,
        OrderStatus.CONFIRMED,
        OrderStatus.SHIPPED,
        OrderStatus.IN_TRANSIT,
        OrderStatus.CANCELLED,
      ];
      
      if (!allowedForVendor.includes(newStatus)) {
        errors.push(`Vendors cannot transition orders to ${newStatus} status`);
      }

      // Vendors can only cancel unshipped orders
      if (newStatus === OrderStatus.CANCELLED) {
        if ([OrderStatus.SHIPPED, OrderStatus.IN_TRANSIT, OrderStatus.DELIVERED].includes(currentStatus)) {
          errors.push('Vendors cannot cancel shipped orders');
        }
      }
    }

    // Admin/Super Admin have full permissions
    if ([UserRole.ADMIN, UserRole.SUPER_ADMIN].includes(userRole)) {
      // Admins can perform any transition, but add warnings for risky operations
      if (newStatus === OrderStatus.CANCELLED && [OrderStatus.DELIVERED, OrderStatus.COMPLETED].includes(currentStatus)) {
        warnings.push('Cancelling a completed/delivered order requires special handling');
      }
      if (newStatus === OrderStatus.REFUNDED && currentStatus !== OrderStatus.CANCELLED) {
        warnings.push('Refunding without cancellation may create inconsistencies');
      }
    }

    return { isValid: errors.length === 0, errors, warnings };
  }

  /**
   * Validate business rules for status transition
   */
  private static validateBusinessRules(
    context: OrderStatusValidationContext,
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const { newStatus, hasShipment, itemsCount } = context;

    // Shipping-related validations
    if (newStatus === OrderStatus.SHIPPED && !hasShipment) {
      warnings.push('No shipping information found. Consider adding tracking details');
    }

    if (newStatus === OrderStatus.IN_TRANSIT && !hasShipment) {
      errors.push('Tracking information is required for IN_TRANSIT status');
    }

    // Order items validation
    if (itemsCount === 0) {
      errors.push('Order has no items');
    }

    // Completion validation
    if (newStatus === OrderStatus.COMPLETED) {
      warnings.push('Completing order will prevent returns and modifications');
    }

    return { isValid: errors.length === 0, errors, warnings };
  }

  /**
   * Check if a specific role can perform a transition
   */
  static canRolePerformTransition(
    role: UserRole,
    fromStatus: OrderStatus,
    toStatus: OrderStatus,
  ): boolean {
    const rolePermissions = this.getRolePermissions(role);
    return rolePermissions.allowedTransitions.some(
      (t) => t.from === fromStatus && t.to === toStatus,
    );
  }

  /**
   * Get allowed transitions for a role
   */
  static getRolePermissions(role: UserRole): {
    allowedTransitions: Array<{ from: OrderStatus; to: OrderStatus }>;
    restrictedStatuses: OrderStatus[];
  } {
    switch (role) {
      case UserRole.CUSTOMER:
        return {
          allowedTransitions: [
            { from: OrderStatus.PENDING, to: OrderStatus.CANCELLED },
            { from: OrderStatus.PROCESSING, to: OrderStatus.CANCELLED },
          ],
          restrictedStatuses: [
            OrderStatus.PROCESSING,
            OrderStatus.CONFIRMED,
            OrderStatus.SHIPPED,
            OrderStatus.IN_TRANSIT,
            OrderStatus.DELIVERED,
            OrderStatus.COMPLETED,
            OrderStatus.REFUNDED,
            OrderStatus.FAILED,
          ],
        };

      case UserRole.VENDOR:
        return {
          allowedTransitions: [
            { from: OrderStatus.PENDING, to: OrderStatus.PROCESSING },
            { from: OrderStatus.PENDING, to: OrderStatus.CONFIRMED },
            { from: OrderStatus.PROCESSING, to: OrderStatus.CONFIRMED },
            { from: OrderStatus.CONFIRMED, to: OrderStatus.SHIPPED },
            { from: OrderStatus.SHIPPED, to: OrderStatus.IN_TRANSIT },
            { from: OrderStatus.PENDING, to: OrderStatus.CANCELLED },
            { from: OrderStatus.PROCESSING, to: OrderStatus.CANCELLED },
            { from: OrderStatus.CONFIRMED, to: OrderStatus.CANCELLED },
          ],
          restrictedStatuses: [
            OrderStatus.COMPLETED,
            OrderStatus.REFUNDED,
            OrderStatus.FAILED,
          ],
        };

      case UserRole.ADMIN:
      case UserRole.SUPER_ADMIN:
        // Admins can perform all transitions
        return {
          allowedTransitions: Object.values(OrderStatus).flatMap((from) =>
            Object.values(OrderStatus)
              .filter((to) => to !== from)
              .map((to) => ({ from, to })),
          ),
          restrictedStatuses: [],
        };

      default:
        return {
          allowedTransitions: [],
          restrictedStatuses: Object.values(OrderStatus),
        };
    }
  }

  /**
   * Get next allowed statuses from current status
   */
  static getNextAllowedStatuses(
    currentStatus: OrderStatus,
    role: UserRole,
  ): OrderStatus[] {
    const permissions = this.getRolePermissions(role);
    return permissions.allowedTransitions
      .filter((t) => t.from === currentStatus)
      .map((t) => t.to);
  }

  /**
   * Check if status is terminal (no further transitions allowed)
   */
  static isTerminalStatus(status: OrderStatus): boolean {
    return [
      OrderStatus.COMPLETED,
      OrderStatus.REFUNDED,
      OrderStatus.FAILED,
    ].includes(status);
  }

  /**
   * Check if status allows cancellation
   */
  static canBeCancelled(status: OrderStatus): boolean {
    return ![
      OrderStatus.CANCELLED,
      OrderStatus.COMPLETED,
      OrderStatus.DELIVERED,
      OrderStatus.REFUNDED,
      OrderStatus.FAILED,
    ].includes(status);
  }

  /**
   * Check if status allows refund
   */
  static canBeRefunded(status: OrderStatus): boolean {
    return [
      OrderStatus.CANCELLED,
      OrderStatus.DELIVERED,
      OrderStatus.COMPLETED,
    ].includes(status);
  }
}
