import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { OrderStatus, UserRole, PaymentStatus } from '@prisma/client';

/**
 * Order Status Workflow Service
 * Manages state transitions, validations, and business rules for order statuses
 */

export interface StatusTransition {
  from: OrderStatus;
  to: OrderStatus;
  allowedRoles: UserRole[];
  requiresPayment?: boolean;
  requiresTrackingNumber?: boolean;
  autoActions?: string[];
}

export interface WorkflowValidation {
  isValid: boolean;
  errors: string[];
}

export interface TransitionContext {
  currentStatus: OrderStatus;
  newStatus: OrderStatus;
  userRole: UserRole;
  paymentStatus?: PaymentStatus;
  hasTrackingNumber?: boolean;
  isCancellable?: boolean;
}

@Injectable()
export class OrderStatusWorkflowService {
  private readonly logger = new Logger(OrderStatusWorkflowService.name);

  /**
   * Define all allowed status transitions with rules
   */
  private readonly transitions: StatusTransition[] = [
    // PENDING transitions
    {
      from: OrderStatus.PENDING,
      to: OrderStatus.PROCESSING,
      allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
      requiresPayment: true,
      autoActions: ['notify_vendor', 'create_invoice'],
    },
    {
      from: OrderStatus.PENDING,
      to: OrderStatus.CANCELLED,
      allowedRoles: [UserRole.CUSTOMER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['refund_payment', 'restore_stock', 'notify_customer'],
    },
    {
      from: OrderStatus.PENDING,
      to: OrderStatus.FAILED,
      allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['restore_stock', 'notify_customer'],
    },

    // PROCESSING transitions
    {
      from: OrderStatus.PROCESSING,
      to: OrderStatus.CONFIRMED,
      allowedRoles: [UserRole.VENDOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['notify_customer', 'prepare_shipping'],
    },
    {
      from: OrderStatus.PROCESSING,
      to: OrderStatus.CANCELLED,
      allowedRoles: [UserRole.CUSTOMER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['refund_payment', 'restore_stock', 'notify_vendor'],
    },

    // CONFIRMED transitions
    {
      from: OrderStatus.CONFIRMED,
      to: OrderStatus.SHIPPED,
      allowedRoles: [UserRole.VENDOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
      requiresTrackingNumber: true,
      autoActions: ['notify_customer', 'send_tracking_info'],
    },
    {
      from: OrderStatus.CONFIRMED,
      to: OrderStatus.CANCELLED,
      allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['refund_payment', 'restore_stock', 'notify_all'],
    },

    // SHIPPED transitions
    {
      from: OrderStatus.SHIPPED,
      to: OrderStatus.IN_TRANSIT,
      allowedRoles: [UserRole.VENDOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['update_tracking', 'notify_customer'],
    },
    {
      from: OrderStatus.SHIPPED,
      to: OrderStatus.DELIVERED,
      allowedRoles: [UserRole.VENDOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['notify_customer', 'request_review'],
    },

    // IN_TRANSIT transitions
    {
      from: OrderStatus.IN_TRANSIT,
      to: OrderStatus.DELIVERED,
      allowedRoles: [UserRole.VENDOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['notify_customer', 'request_review', 'start_completion_timer'],
    },

    // DELIVERED transitions
    {
      from: OrderStatus.DELIVERED,
      to: OrderStatus.COMPLETED,
      allowedRoles: [UserRole.CUSTOMER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['release_vendor_payout', 'archive_order'],
    },
    {
      from: OrderStatus.DELIVERED,
      to: OrderStatus.REFUNDED,
      allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['process_refund', 'restore_stock', 'notify_all'],
    },

    // COMPLETED transitions (minimal - order is final)
    {
      from: OrderStatus.COMPLETED,
      to: OrderStatus.REFUNDED,
      allowedRoles: [UserRole.SUPER_ADMIN],
      autoActions: ['process_exceptional_refund', 'notify_all', 'create_incident'],
    },

    // CANCELLED transitions (terminal state, but can be refunded)
    {
      from: OrderStatus.CANCELLED,
      to: OrderStatus.REFUNDED,
      allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['process_refund', 'notify_customer'],
    },

    // FAILED transitions
    {
      from: OrderStatus.FAILED,
      to: OrderStatus.PENDING,
      allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['retry_payment', 'notify_customer'],
    },
    {
      from: OrderStatus.FAILED,
      to: OrderStatus.CANCELLED,
      allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
      autoActions: ['restore_stock', 'notify_customer'],
    },
  ];

  /**
   * Get all possible next statuses for a given current status and user role
   */
  getAvailableTransitions(
    currentStatus: OrderStatus,
    userRole: UserRole,
  ): OrderStatus[] {
    return this.transitions
      .filter(
        (t) =>
          t.from === currentStatus && t.allowedRoles.includes(userRole),
      )
      .map((t) => t.to);
  }

  /**
   * Validate if a status transition is allowed
   */
  validateTransition(context: TransitionContext): WorkflowValidation {
    const errors: string[] = [];

    // Find matching transition rule
    const transition = this.transitions.find(
      (t) => t.from === context.currentStatus && t.to === context.newStatus,
    );

    if (!transition) {
      errors.push(
        `Transition from ${context.currentStatus} to ${context.newStatus} is not allowed`,
      );
      return { isValid: false, errors };
    }

    // Check role permission
    if (!transition.allowedRoles.includes(context.userRole)) {
      errors.push(
        `User role ${context.userRole} is not authorized to perform this transition`,
      );
    }

    // Check payment requirement
    if (transition.requiresPayment && context.paymentStatus !== PaymentStatus.PAID) {
      errors.push(
        `Payment must be completed before transitioning to ${context.newStatus}`,
      );
    }

    // Check tracking number requirement
    if (transition.requiresTrackingNumber && !context.hasTrackingNumber) {
      errors.push(
        `Tracking number is required when transitioning to ${context.newStatus}`,
      );
    }

    // Check if order is cancellable
    if (
      context.newStatus === OrderStatus.CANCELLED &&
      context.isCancellable === false
    ) {
      errors.push('Order cannot be cancelled at this stage');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Check if a status transition is allowed
   */
  canTransition(
    from: OrderStatus,
    to: OrderStatus,
    userRole: UserRole,
  ): boolean {
    const transition = this.transitions.find(
      (t) => t.from === from && t.to === to,
    );

    if (!transition) {
      return false;
    }

    return transition.allowedRoles.includes(userRole);
  }

  /**
   * Get transition details
   */
  getTransition(
    from: OrderStatus,
    to: OrderStatus,
  ): StatusTransition | undefined {
    return this.transitions.find((t) => t.from === from && t.to === to);
  }

  /**
   * Get auto-actions for a transition
   */
  getAutoActions(from: OrderStatus, to: OrderStatus): string[] {
    const transition = this.getTransition(from, to);
    return transition?.autoActions || [];
  }

  /**
   * Check if order is in a terminal state
   */
  isTerminalStatus(status: OrderStatus): boolean {
    const terminalStatuses = [
      OrderStatus.COMPLETED,
      OrderStatus.REFUNDED,
    ];
    return terminalStatuses.includes(status);
  }

  /**
   * Check if order can be cancelled based on current status
   */
  isCancellable(status: OrderStatus, userRole: UserRole): boolean {
    const cancellableStatuses = [
      OrderStatus.PENDING,
      OrderStatus.PROCESSING,
      OrderStatus.CONFIRMED,
    ];

    if (!cancellableStatuses.includes(status)) {
      return false;
    }

    return this.canTransition(status, OrderStatus.CANCELLED, userRole);
  }

  /**
   * Check if order can be refunded
   */
  isRefundable(status: OrderStatus, paymentStatus: PaymentStatus): boolean {
    const refundableStatuses = [
      OrderStatus.CANCELLED,
      OrderStatus.DELIVERED,
      OrderStatus.COMPLETED,
    ];

    return (
      refundableStatuses.includes(status) &&
      paymentStatus === PaymentStatus.PAID
    );
  }

  /**
   * Get human-readable status description
   */
  getStatusDescription(status: OrderStatus): string {
    const descriptions: Record<OrderStatus, string> = {
      [OrderStatus.PENDING]: 'Order created and awaiting payment confirmation',
      [OrderStatus.PROCESSING]: 'Payment received, order is being prepared',
      [OrderStatus.CONFIRMED]: 'Order confirmed by vendor and ready for shipment',
      [OrderStatus.SHIPPED]: 'Order has been shipped',
      [OrderStatus.IN_TRANSIT]: 'Order is in transit to delivery address',
      [OrderStatus.DELIVERED]: 'Order has been delivered to customer',
      [OrderStatus.COMPLETED]: 'Order completed successfully',
      [OrderStatus.CANCELLED]: 'Order has been cancelled',
      [OrderStatus.REFUNDED]: 'Payment has been refunded',
      [OrderStatus.FAILED]: 'Order failed due to payment or other issues',
    };

    return descriptions[status] || 'Unknown status';
  }

  /**
   * Get status workflow stage
   */
  getStatusStage(status: OrderStatus): string {
    const stages: Record<OrderStatus, string> = {
      [OrderStatus.PENDING]: 'payment',
      [OrderStatus.PROCESSING]: 'preparation',
      [OrderStatus.CONFIRMED]: 'preparation',
      [OrderStatus.SHIPPED]: 'delivery',
      [OrderStatus.IN_TRANSIT]: 'delivery',
      [OrderStatus.DELIVERED]: 'completion',
      [OrderStatus.COMPLETED]: 'completion',
      [OrderStatus.CANCELLED]: 'cancelled',
      [OrderStatus.REFUNDED]: 'refunded',
      [OrderStatus.FAILED]: 'failed',
    };

    return stages[status] || 'unknown';
  }

  /**
   * Calculate estimated days to next status
   */
  getEstimatedDaysToNextStatus(currentStatus: OrderStatus): number | null {
    const estimations: Partial<Record<OrderStatus, number>> = {
      [OrderStatus.PENDING]: 1, // 1 day to process payment
      [OrderStatus.PROCESSING]: 2, // 2 days to confirm
      [OrderStatus.CONFIRMED]: 1, // 1 day to ship
      [OrderStatus.SHIPPED]: 3, // 3 days to deliver
      [OrderStatus.IN_TRANSIT]: 2, // 2 days to deliver
      [OrderStatus.DELIVERED]: 7, // 7 days before auto-complete
    };

    return estimations[currentStatus] || null;
  }

  /**
   * Get all statuses in order workflow sequence
   */
  getWorkflowSequence(): OrderStatus[] {
    return [
      OrderStatus.PENDING,
      OrderStatus.PROCESSING,
      OrderStatus.CONFIRMED,
      OrderStatus.SHIPPED,
      OrderStatus.IN_TRANSIT,
      OrderStatus.DELIVERED,
      OrderStatus.COMPLETED,
    ];
  }

  /**
   * Get status progress percentage (0-100)
   */
  getStatusProgress(status: OrderStatus): number {
    const sequence = this.getWorkflowSequence();
    const index = sequence.indexOf(status);

    if (index === -1) {
      // Non-standard statuses
      if (status === OrderStatus.CANCELLED) return 0;
      if (status === OrderStatus.FAILED) return 0;
      if (status === OrderStatus.REFUNDED) return 50;
      return 0;
    }

    return Math.round((index / (sequence.length - 1)) * 100);
  }

  /**
   * Validate transition and throw exception if invalid
   */
  validateTransitionOrThrow(context: TransitionContext): void {
    const validation = this.validateTransition(context);

    if (!validation.isValid) {
      throw new BadRequestException({
        message: 'Invalid status transition',
        errors: validation.errors,
      });
    }
  }

  /**
   * Log transition attempt
   */
  logTransition(
    orderId: string,
    from: OrderStatus,
    to: OrderStatus,
    userRole: UserRole,
    success: boolean,
    reason?: string,
  ): void {
    const logLevel = success ? 'log' : 'warn';
    this.logger[logLevel](
      `Order ${orderId}: ${from} -> ${to} by ${userRole} - ${success ? 'SUCCESS' : 'FAILED'}${reason ? `: ${reason}` : ''}`,
    );
  }
}
