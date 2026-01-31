import { OrderStatus, UserRole } from '@prisma/client';

/**
 * Defines valid status transitions based on current status
 */
export const ORDER_STATUS_TRANSITIONS: Record<
  OrderStatus,
  OrderStatus[]
> = {
  [OrderStatus.PENDING]: [
    OrderStatus.PROCESSING,
    OrderStatus.CONFIRMED,
    OrderStatus.CANCELLED,
    OrderStatus.FAILED,
  ],
  [OrderStatus.PROCESSING]: [
    OrderStatus.CONFIRMED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.CONFIRMED]: [
    OrderStatus.SHIPPED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.SHIPPED]: [
    OrderStatus.IN_TRANSIT,
    OrderStatus.DELIVERED,
  ],
  [OrderStatus.IN_TRANSIT]: [
    OrderStatus.DELIVERED,
  ],
  [OrderStatus.DELIVERED]: [
    OrderStatus.COMPLETED,
    OrderStatus.REFUNDED,
  ],
  [OrderStatus.COMPLETED]: [
    OrderStatus.REFUNDED,
  ],
  [OrderStatus.CANCELLED]: [],
  [OrderStatus.REFUNDED]: [],
  [OrderStatus.FAILED]: [
    OrderStatus.PENDING,
    OrderStatus.CANCELLED,
  ],
};

/**
 * Defines which roles can perform which status transitions
 */
export const ROLE_TRANSITION_PERMISSIONS: Record<
  UserRole,
  Partial<Record<OrderStatus, OrderStatus[]>>
> = {
  [UserRole.CUSTOMER]: {
    [OrderStatus.PENDING]: [OrderStatus.CANCELLED],
    [OrderStatus.PROCESSING]: [OrderStatus.CANCELLED],
    [OrderStatus.DELIVERED]: [OrderStatus.REFUNDED],
  },
  [UserRole.VENDOR]: {
    [OrderStatus.PENDING]: [OrderStatus.PROCESSING, OrderStatus.CONFIRMED],
    [OrderStatus.PROCESSING]: [OrderStatus.CONFIRMED],
    [OrderStatus.CONFIRMED]: [OrderStatus.SHIPPED],
    [OrderStatus.SHIPPED]: [OrderStatus.IN_TRANSIT],
    [OrderStatus.IN_TRANSIT]: [OrderStatus.DELIVERED],
  },
  [UserRole.ADMIN]: {
    [OrderStatus.PENDING]: [
      OrderStatus.PROCESSING,
      OrderStatus.CONFIRMED,
      OrderStatus.CANCELLED,
      OrderStatus.FAILED,
    ],
    [OrderStatus.PROCESSING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
    [OrderStatus.CONFIRMED]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
    [OrderStatus.SHIPPED]: [OrderStatus.IN_TRANSIT, OrderStatus.DELIVERED],
    [OrderStatus.IN_TRANSIT]: [OrderStatus.DELIVERED],
    [OrderStatus.DELIVERED]: [OrderStatus.COMPLETED, OrderStatus.REFUNDED],
    [OrderStatus.COMPLETED]: [OrderStatus.REFUNDED],
    [OrderStatus.FAILED]: [OrderStatus.PENDING, OrderStatus.CANCELLED],
  },
  [UserRole.SUPER_ADMIN]: Object.keys(OrderStatus).reduce((acc, status) => {
    acc[status as OrderStatus] = ORDER_STATUS_TRANSITIONS[status as OrderStatus];
    return acc;
  }, {} as Partial<Record<OrderStatus, OrderStatus[]>>),
};

/**
 * Status transition that requires additional validation
 */
export interface TransitionValidationRule {
  requiresPayment?: boolean;
  requiresTracking?: boolean;
  requiresAddress?: boolean;
  allowedPaymentStatuses?: string[];
  maxDaysFromCreation?: number;
  maxDaysFromPreviousStatus?: number;
}

/**
 * Validation rules for specific transitions
 */
export const TRANSITION_VALIDATION_RULES: Partial<
  Record<OrderStatus, TransitionValidationRule>
> = {
  [OrderStatus.PROCESSING]: {
    requiresPayment: true,
    allowedPaymentStatuses: ['PAID', 'PROCESSING'],
  },
  [OrderStatus.CONFIRMED]: {
    requiresPayment: true,
    allowedPaymentStatuses: ['PAID'],
  },
  [OrderStatus.SHIPPED]: {
    requiresTracking: true,
    requiresPayment: true,
    allowedPaymentStatuses: ['PAID'],
  },
  [OrderStatus.IN_TRANSIT]: {
    requiresTracking: true,
  },
  [OrderStatus.DELIVERED]: {
    maxDaysFromCreation: 90, // Must be delivered within 90 days
  },
  [OrderStatus.COMPLETED]: {
    maxDaysFromPreviousStatus: 14, // Must be completed within 14 days of delivery
  },
  [OrderStatus.CANCELLED]: {
    maxDaysFromCreation: 30, // Can only cancel within 30 days
  },
};

/**
 * Status categories for filtering and logic
 */
export enum StatusCategory {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  FULFILLED = 'FULFILLED',
  CLOSED = 'CLOSED',
}

/**
 * Maps statuses to categories
 */
export const STATUS_CATEGORIES: Record<OrderStatus, StatusCategory> = {
  [OrderStatus.PENDING]: StatusCategory.PENDING,
  [OrderStatus.PROCESSING]: StatusCategory.ACTIVE,
  [OrderStatus.CONFIRMED]: StatusCategory.ACTIVE,
  [OrderStatus.SHIPPED]: StatusCategory.ACTIVE,
  [OrderStatus.IN_TRANSIT]: StatusCategory.ACTIVE,
  [OrderStatus.DELIVERED]: StatusCategory.FULFILLED,
  [OrderStatus.COMPLETED]: StatusCategory.CLOSED,
  [OrderStatus.CANCELLED]: StatusCategory.CLOSED,
  [OrderStatus.REFUNDED]: StatusCategory.CLOSED,
  [OrderStatus.FAILED]: StatusCategory.CLOSED,
};

/**
 * Check if a status is final (no further transitions allowed)
 */
export function isFinalStatus(status: OrderStatus): boolean {
  return ORDER_STATUS_TRANSITIONS[status].length === 0;
}

/**
 * Check if a status is cancellable
 */
export function isCancellableStatus(status: OrderStatus): boolean {
  return ORDER_STATUS_TRANSITIONS[status].includes(OrderStatus.CANCELLED);
}

/**
 * Check if a status allows refunds
 */
export function isRefundableStatus(status: OrderStatus): boolean {
  return ORDER_STATUS_TRANSITIONS[status].includes(OrderStatus.REFUNDED);
}

/**
 * Get status display information
 */
export interface StatusDisplayInfo {
  label: string;
  color: string;
  icon: string;
  description: string;
}

export const STATUS_DISPLAY_INFO: Record<OrderStatus, StatusDisplayInfo> = {
  [OrderStatus.PENDING]: {
    label: 'En attente',
    color: 'warning',
    icon: 'clock',
    description: 'Commande créée, en attente de paiement',
  },
  [OrderStatus.PROCESSING]: {
    label: 'En traitement',
    color: 'info',
    icon: 'spinner',
    description: 'Paiement reçu, préparation de la commande',
  },
  [OrderStatus.CONFIRMED]: {
    label: 'Confirmée',
    color: 'success',
    icon: 'check-circle',
    description: 'Commande confirmée par le vendeur',
  },
  [OrderStatus.SHIPPED]: {
    label: 'Expédiée',
    color: 'primary',
    icon: 'truck',
    description: 'Commande expédiée',
  },
  [OrderStatus.IN_TRANSIT]: {
    label: 'En transit',
    color: 'primary',
    icon: 'truck-loading',
    description: 'En cours de livraison',
  },
  [OrderStatus.DELIVERED]: {
    label: 'Livrée',
    color: 'success',
    icon: 'box-check',
    description: 'Livrée au client',
  },
  [OrderStatus.COMPLETED]: {
    label: 'Terminée',
    color: 'success',
    icon: 'check-double',
    description: 'Commande terminée',
  },
  [OrderStatus.CANCELLED]: {
    label: 'Annulée',
    color: 'danger',
    icon: 'times-circle',
    description: 'Commande annulée',
  },
  [OrderStatus.REFUNDED]: {
    label: 'Remboursée',
    color: 'secondary',
    icon: 'undo',
    description: 'Paiement remboursé',
  },
  [OrderStatus.FAILED]: {
    label: 'Échouée',
    color: 'danger',
    icon: 'exclamation-triangle',
    description: 'Paiement échoué',
  },
};
