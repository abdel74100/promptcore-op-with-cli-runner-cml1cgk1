/**
 * Error Message Catalog
 * 
 * Centralized error messages for consistent user-facing error communication
 */

export const ERROR_MESSAGES = {
  // Authentication & Authorization
  AUTH: {
    INVALID_CREDENTIALS: 'Invalid email or password',
    TOKEN_EXPIRED: 'Your session has expired. Please login again',
    TOKEN_INVALID: 'Invalid authentication token',
    UNAUTHORIZED: 'You must be logged in to perform this action',
    INSUFFICIENT_PERMISSIONS: 'You do not have permission to perform this action',
    ACCOUNT_DISABLED: 'Your account has been disabled',
    EMAIL_NOT_VERIFIED: 'Please verify your email address',
    PASSWORD_RESET_TOKEN_INVALID: 'Password reset token is invalid or expired',
  },

  // Validation
  VALIDATION: {
    REQUIRED_FIELD: (field: string) => `${field} is required`,
    INVALID_FORMAT: (field: string) => `${field} has invalid format`,
    MIN_LENGTH: (field: string, min: number) => `${field} must be at least ${min} characters`,
    MAX_LENGTH: (field: string, max: number) => `${field} must not exceed ${max} characters`,
    MIN_VALUE: (field: string, min: number) => `${field} must be at least ${min}`,
    MAX_VALUE: (field: string, max: number) => `${field} must not exceed ${max}`,
    INVALID_EMAIL: 'Email address is not valid',
    INVALID_URL: 'URL is not valid',
    INVALID_DATE: 'Date format is invalid',
    INVALID_UUID: 'Invalid identifier format',
    INVALID_ENUM: (field: string, values: string[]) => 
      `${field} must be one of: ${values.join(', ')}`,
  },

  // Resources
  RESOURCE: {
    NOT_FOUND: (resource: string) => `${resource} not found`,
    ALREADY_EXISTS: (resource: string, field: string) => 
      `${resource} with this ${field} already exists`,
    DELETION_FAILED: (resource: string) => `Failed to delete ${resource}`,
    UPDATE_FAILED: (resource: string) => `Failed to update ${resource}`,
    CREATION_FAILED: (resource: string) => `Failed to create ${resource}`,
  },

  // User
  USER: {
    NOT_FOUND: 'User not found',
    EMAIL_EXISTS: 'Email address is already registered',
    INVALID_PASSWORD: 'Current password is incorrect',
    PASSWORD_MISMATCH: 'Passwords do not match',
    PROFILE_UPDATE_FAILED: 'Failed to update profile',
  },

  // Vendor
  VENDOR: {
    NOT_FOUND: 'Vendor not found',
    NOT_VERIFIED: 'Vendor account is not verified',
    ALREADY_VERIFIED: 'Vendor account is already verified',
    PENDING_VERIFICATION: 'Vendor verification is pending',
    VERIFICATION_FAILED: 'Vendor verification failed',
    SUSPENDED: 'Vendor account is suspended',
    STRIPE_NOT_CONNECTED: 'Stripe account is not connected',
  },

  // Product
  PRODUCT: {
    NOT_FOUND: 'Product not found',
    INSUFFICIENT_STOCK: 'Insufficient stock available',
    OUT_OF_STOCK: 'Product is out of stock',
    NOT_AVAILABLE: 'Product is not available',
    PRICE_CHANGED: 'Product price has changed',
    INVALID_VARIANT: 'Invalid product variant',
    VENDOR_MISMATCH: 'Product does not belong to this vendor',
  },

  // Category
  CATEGORY: {
    NOT_FOUND: 'Category not found',
    ALREADY_EXISTS: 'Category already exists',
    HAS_PRODUCTS: 'Cannot delete category with products',
    INVALID_PARENT: 'Invalid parent category',
  },

  // Cart
  CART: {
    NOT_FOUND: 'Cart not found',
    EMPTY: 'Cart is empty',
    ITEM_NOT_FOUND: 'Item not found in cart',
    QUANTITY_EXCEEDED: 'Requested quantity exceeds available stock',
    INVALID_QUANTITY: 'Invalid quantity',
    UPDATE_FAILED: 'Failed to update cart',
  },

  // Order
  ORDER: {
    NOT_FOUND: 'Order not found',
    CREATION_FAILED: 'Failed to create order',
    INVALID_STATUS: 'Invalid order status',
    CANNOT_CANCEL: 'Order cannot be cancelled',
    CANNOT_REFUND: 'Order cannot be refunded',
    ALREADY_PAID: 'Order is already paid',
    PAYMENT_PENDING: 'Payment is pending',
    INSUFFICIENT_INVENTORY: 'Insufficient inventory for order',
    VENDOR_MISMATCH: 'Order does not belong to this vendor',
    STATUS_TRANSITION_INVALID: (from: string, to: string) =>
      `Cannot transition order from ${from} to ${to}`,
  },

  // Payment
  PAYMENT: {
    FAILED: 'Payment processing failed',
    DECLINED: 'Payment was declined',
    INSUFFICIENT_FUNDS: 'Insufficient funds',
    INVALID_CARD: 'Invalid card details',
    CARD_EXPIRED: 'Card has expired',
    PROCESSING_ERROR: 'Payment processing error',
    REFUND_FAILED: 'Refund processing failed',
    STRIPE_ERROR: 'Payment gateway error',
    AMOUNT_MISMATCH: 'Payment amount does not match order total',
  },

  // Search
  SEARCH: {
    QUERY_TOO_SHORT: 'Search query must be at least 2 characters',
    QUERY_TOO_LONG: 'Search query is too long',
    INVALID_FILTERS: 'Invalid search filters',
    SERVICE_UNAVAILABLE: 'Search service is temporarily unavailable',
  },

  // File Upload
  FILE: {
    TOO_LARGE: (maxSize: string) => `File size exceeds maximum of ${maxSize}`,
    INVALID_TYPE: (allowed: string[]) => 
      `Invalid file type. Allowed types: ${allowed.join(', ')}`,
    UPLOAD_FAILED: 'File upload failed',
    NOT_FOUND: 'File not found',
    PROCESSING_FAILED: 'File processing failed',
  },

  // Rate Limiting
  RATE_LIMIT: {
    EXCEEDED: (limit: number, window: string) =>
      `Rate limit exceeded. Maximum ${limit} requests per ${window}`,
    TOO_MANY_REQUESTS: 'Too many requests. Please try again later',
  },

  // Database
  DATABASE: {
    CONNECTION_ERROR: 'Database connection error',
    QUERY_FAILED: 'Database query failed',
    CONSTRAINT_VIOLATION: 'Database constraint violation',
    TRANSACTION_FAILED: 'Transaction failed',
    UNIQUE_CONSTRAINT: (field: string) => `${field} must be unique`,
    FOREIGN_KEY_CONSTRAINT: 'Referenced record does not exist',
  },

  // External Services
  EXTERNAL: {
    SERVICE_UNAVAILABLE: (service: string) => `${service} is temporarily unavailable`,
    TIMEOUT: (service: string) => `${service} request timed out`,
    CONFIGURATION_ERROR: (service: string) => `${service} configuration error`,
    API_ERROR: (service: string) => `${service} API error`,
  },

  // Generic
  GENERIC: {
    INTERNAL_ERROR: 'An unexpected error occurred',
    BAD_REQUEST: 'Invalid request',
    NOT_IMPLEMENTED: 'Feature not implemented',
    SERVICE_UNAVAILABLE: 'Service temporarily unavailable',
    MAINTENANCE: 'Service is under maintenance',
    OPERATION_FAILED: 'Operation failed',
  },
};

/**
 * Helper to get error message with fallback
 */
export function getErrorMessage(
  category: keyof typeof ERROR_MESSAGES,
  key: string,
  fallback: string = 'An error occurred',
): string {
  const categoryMessages = ERROR_MESSAGES[category];
  if (!categoryMessages) return fallback;
  
  const message = (categoryMessages as any)[key];
  return typeof message === 'string' ? message : fallback;
}
