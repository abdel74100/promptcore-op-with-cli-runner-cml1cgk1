import { OrderStatus, UserRole } from '@prisma/client';
import { ForbiddenException, BadRequestException } from '@nestjs/common';

/**
 * Order State Machine
 * Manages state transitions with validation and role-based access
 */

export interface StateTransition {
  from: OrderStatus;
  to: OrderStatus;
  allowedRoles: UserRole[];
  requiresPayment?: boolean;
  requiresTracking?: boolean;
  canRevert?: boolean;
  description: string;
}

export interface StateMachineConfig {
  transitions: StateTransition[];
  terminalStates: OrderStatus[];
  reversibleStates: OrderStatus[];
}

export class OrderStateMachine {
  private readonly config: StateMachineConfig;

  constructor() {
    this.config = {
      transitions: this.defineTransitions(),
      terminalStates: [
        OrderStatus.COMPLETED,
        OrderStatus.CANCELLED,
        OrderStatus.REFUNDED,
        OrderStatus.FAILED,
      ],
      reversibleStates: [
        OrderStatus.PENDING,
        OrderStatus.PROCESSING,
        OrderStatus.CONFIRMED,
      ],
    };
  }

  /**
   * Define all valid state transitions
   */
  private defineTransitions(): StateTransition[] {
    return [
      // From PENDING
      {
        from: OrderStatus.PENDING,
        to: OrderStatus.PROCESSING,
        allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
        requiresPayment: true,
        description: 'Payment received, processing order',
      },
      {
        from: OrderStatus.PENDING,
        to: OrderStatus.CANCELLED,
        allowedRoles: [UserRole.CUSTOMER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
        description: 'Order cancelled before payment',
      },
      {
        from: OrderStatus.PENDING,
        to: OrderStatus.FAILED,
        allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
        description: 'Payment failed',
      },

      // From PROCESSING
      {
        from: OrderStatus.PROCESSING,
        to: OrderStatus.CONFIRMED,
        allowedRoles: [UserRole.VENDOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
        description: 'Order confirmed by vendor',
      },
      {
        from: OrderStatus.PROCESSING,
        to: OrderStatus.CANCELLED,
        allowedRoles: [UserRole.CUSTOMER, UserRole.VENDOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
        description: 'Order cancelled during processing',
      },
      {
        from: OrderStatus.PROCESSING,
        to: OrderStatus.PENDING,
        allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
        canRevert: true,
        description: 'Reverted to pending',
      },

      // From CONFIRMED
      {
        from: OrderStatus.CONFIRMED,
        to: OrderStatus.SHIPPED,
        allowedRoles: [UserRole.VENDOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
        requiresTracking: true,
        description: 'Order shipped with tracking',
      },
      {
        from: OrderStatus.CONFIRMED,
        to: OrderStatus.CANCELLED,
        allowedRoles: [UserRole.VENDOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
        description: 'Order cancelled after confirmation',
      },
      {
        from: OrderStatus.CONFIRMED,
        to: OrderStatus.PROCESSING,
        allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
        canRevert: true,
        description: 'Reverted to processing',
      },

      // From SHIPPED
      {
        from: OrderStatus.SHIPPED,
        to: OrderStatus.IN_TRANSIT,
        allowedRoles: [UserRole.VENDOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
        description: 'Package in transit',
      },
      {
        from: OrderStatus.SHIPPED,
        to: OrderStatus.DELIVERED,
        allowedRoles: [UserRole.VENDOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
        description: 'Package delivered',
      },
      {
        from: OrderStatus.SHIPPED,
        to: OrderStatus.CONFIRMED,
        allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
        canRevert: true,
        description: 'Reverted to confirmed',
      },

      // From IN_TRANSIT
      {
        from: OrderStatus.IN_TRANSIT,
        to: OrderStatus.DELIVERED,
        allowedRoles: [UserRole.VENDOR, UserRole.ADMIN, UserRole.SUPER_ADMIN],
        description: 'Package delivered',
      },
      {
        from: OrderStatus.IN_TRANSIT,
        to: OrderStatus.SHIPPED,
        allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
        canRevert: true,
        description: 'Reverted to shipped',
      },

      // From DELIVERED
      {
        from: OrderStatus.DELIVERED,
        to: OrderStatus.COMPLETED,
        allowedRoles: [UserRole.CUSTOMER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
        description: 'Order completed successfully',
      },
      {
        from: OrderStatus.DELIVERED,
        to: OrderStatus.REFUNDED,
        allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
        description: 'Order refunded after delivery',
      },

      // From COMPLETED
      {
        from: OrderStatus.COMPLETED,
        to: OrderStatus.REFUNDED,
        allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
        description: 'Order refunded after completion',
      },

      // From CANCELLED - can be reverted in some cases
      {
        from: OrderStatus.CANCELLED,
        to: OrderStatus.PENDING,
        allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
        canRevert: true,
        description: 'Cancelled order restored',
      },

      // From FAILED - can be retried
      {
        from: OrderStatus.FAILED,
        to: OrderStatus.PENDING,
        allowedRoles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
        canRevert: true,
        description: 'Failed order retry',
      },

      // Refund can revert to previous state in rare cases
      {
        from: OrderStatus.REFUNDED,
        to: OrderStatus.COMPLETED,
        allowedRoles: [UserRole.SUPER_ADMIN],
        canRevert: true,
        description: 'Refund reversed',
      },
    ];
  }

  /**
   * Check if transition is valid
   */
  canTransition(
    from: OrderStatus,
    to: OrderStatus,
    userRole: UserRole,
  ): { valid: boolean; reason?: string } {
    if (from === to) {
      return { valid: false, reason: 'Cannot transition to the same status' };
    }

    const transition = this.findTransition(from, to);

    if (!transition) {
      return {
        valid: false,
        reason: `No valid transition from ${from} to ${to}`,
      };
    }

    if (!transition.allowedRoles.includes(userRole)) {
      return {
        valid: false,
        reason: `Role ${userRole} is not allowed to perform this transition`,
      };
    }

    return { valid: true };
  }

  /**
   * Get transition details
   */
  getTransition(from: OrderStatus, to: OrderStatus): StateTransition | null {
    return this.findTransition(from, to);
  }

  /**
   * Get all valid next states from current state
   */
  getValidNextStates(
    currentStatus: OrderStatus,
    userRole: UserRole,
  ): OrderStatus[] {
    return this.config.transitions
      .filter(
        (t) =>
          t.from === currentStatus && t.allowedRoles.includes(userRole),
      )
      .map((t) => t.to);
  }

  /**
   * Check if state is terminal (cannot move forward)
   */
  isTerminalState(status: OrderStatus): boolean {
    return this.config.terminalStates.includes(status);
  }

  /**
   * Check if state is reversible
   */
  isReversibleState(status: OrderStatus): boolean {
    return this.config.reversibleStates.includes(status);
  }

  /**
   * Get all possible transitions for a role
   */
  getTransitionsForRole(role: UserRole): StateTransition[] {
    return this.config.transitions.filter((t) =>
      t.allowedRoles.includes(role),
    );
  }

  /**
   * Validate transition with additional requirements
   */
  validateTransition(
    from: OrderStatus,
    to: OrderStatus,
    userRole: UserRole,
    context: {
      hasPayment?: boolean;
      hasTracking?: boolean;
    },
  ): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    const canTransitionResult = this.canTransition(from, to, userRole);
    if (!canTransitionResult.valid) {
      errors.push(canTransitionResult.reason!);
      return { valid: false, errors };
    }

    const transition = this.findTransition(from, to);
    if (!transition) {
      errors.push('Transition not found');
      return { valid: false, errors };
    }

    if (transition.requiresPayment && !context.hasPayment) {
      errors.push('Payment is required for this transition');
    }

    if (transition.requiresTracking && !context.hasTracking) {
      errors.push('Tracking information is required for this transition');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get transition path between two states
   */
  getTransitionPath(
    from: OrderStatus,
    to: OrderStatus,
  ): OrderStatus[] | null {
    if (from === to) return [from];

    const visited = new Set<OrderStatus>();
    const queue: { status: OrderStatus; path: OrderStatus[] }[] = [
      { status: from, path: [from] },
    ];

    while (queue.length > 0) {
      const { status, path } = queue.shift()!;

      if (status === to) {
        return path;
      }

      if (visited.has(status)) {
        continue;
      }

      visited.add(status);

      const nextStates = this.config.transitions
        .filter((t) => t.from === status)
        .map((t) => t.to);

      for (const nextStatus of nextStates) {
        if (!visited.has(nextStatus)) {
          queue.push({
            status: nextStatus,
            path: [...path, nextStatus],
          });
        }
      }
    }

    return null;
  }

  /**
   * Get workflow stages in order
   */
  getWorkflowStages(): OrderStatus[] {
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
   * Calculate progress percentage
   */
  calculateProgress(status: OrderStatus): number {
    const stages = this.getWorkflowStages();
    const currentIndex = stages.indexOf(status);

    if (currentIndex === -1) {
      if (status === OrderStatus.CANCELLED || status === OrderStatus.FAILED) {
        return 0;
      }
      if (status === OrderStatus.REFUNDED) {
        return 50;
      }
      return 0;
    }

    return Math.round(((currentIndex + 1) / stages.length) * 100);
  }

  /**
   * Find transition between two states
   */
  private findTransition(
    from: OrderStatus,
    to: OrderStatus,
  ): StateTransition | null {
    return (
      this.config.transitions.find((t) => t.from === from && t.to === to) ||
      null
    );
  }

  /**
   * Get human-readable status name
   */
  getStatusLabel(status: OrderStatus): string {
    const labels: Record<OrderStatus, string> = {
      [OrderStatus.PENDING]: 'En attente',
      [OrderStatus.PROCESSING]: 'En traitement',
      [OrderStatus.CONFIRMED]: 'Confirmée',
      [OrderStatus.SHIPPED]: 'Expédiée',
      [OrderStatus.IN_TRANSIT]: 'En transit',
      [OrderStatus.DELIVERED]: 'Livrée',
      [OrderStatus.COMPLETED]: 'Terminée',
      [OrderStatus.CANCELLED]: 'Annulée',
      [OrderStatus.REFUNDED]: 'Remboursée',
      [OrderStatus.FAILED]: 'Échouée',
    };

    return labels[status] || status;
  }

  /**
   * Get status color for UI
   */
  getStatusColor(status: OrderStatus): string {
    const colors: Record<OrderStatus, string> = {
      [OrderStatus.PENDING]: 'warning',
      [OrderStatus.PROCESSING]: 'info',
      [OrderStatus.CONFIRMED]: 'primary',
      [OrderStatus.SHIPPED]: 'primary',
      [OrderStatus.IN_TRANSIT]: 'primary',
      [OrderStatus.DELIVERED]: 'success',
      [OrderStatus.COMPLETED]: 'success',
      [OrderStatus.CANCELLED]: 'danger',
      [OrderStatus.REFUNDED]: 'warning',
      [OrderStatus.FAILED]: 'danger',
    };

    return colors[status] || 'default';
  }

  /**
   * Get status icon
   */
  getStatusIcon(status: OrderStatus): string {
    const icons: Record<OrderStatus, string> = {
      [OrderStatus.PENDING]: 'clock',
      [OrderStatus.PROCESSING]: 'cog',
      [OrderStatus.CONFIRMED]: 'check-circle',
      [OrderStatus.SHIPPED]: 'box',
      [OrderStatus.IN_TRANSIT]: 'truck',
      [OrderStatus.DELIVERED]: 'home',
      [OrderStatus.COMPLETED]: 'check-double',
      [OrderStatus.CANCELLED]: 'times-circle',
      [OrderStatus.REFUNDED]: 'undo',
      [OrderStatus.FAILED]: 'exclamation-triangle',
    };

    return icons[status] || 'circle';
  }
}
