/**
 * Centralized error codes for the application
 * 
 * Pattern: CATEGORY_SPECIFIC_ERROR
 * Categories: AUTH, USER, VENDOR, PRODUCT, ORDER, PAYMENT, etc.
 */
export enum ErrorCode {
  // Generic errors (1xxx)
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
  BAD_REQUEST = 'BAD_REQUEST',
  NOT_FOUND = 'NOT_FOUND',
  CONFLICT = 'CONFLICT',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  BUSINESS_RULE_VIOLATION = 'BUSINESS_RULE_VIOLATION',
  INVALID_OPERATION = 'INVALID_OPERATION',

  // Authentication & Authorization (2xxx)
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  INVALID_TOKEN = 'INVALID_TOKEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  ACCOUNT_DISABLED = 'ACCOUNT_DISABLED',
  EMAIL_NOT_VERIFIED = 'EMAIL_NOT_VERIFIED',
  SESSION_EXPIRED = 'SESSION_EXPIRED',

  // User errors (3xxx)
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  USER_ALREADY_EXISTS = 'USER_ALREADY_EXISTS',
  USER_PROFILE_INCOMPLETE = 'USER_PROFILE_INCOMPLETE',
  INVALID_USER_STATUS = 'INVALID_USER_STATUS',

  // Vendor errors (4xxx)
  VENDOR_NOT_FOUND = 'VENDOR_NOT_FOUND',
  VENDOR_NOT_VERIFIED = 'VENDOR_NOT_VERIFIED',
  VENDOR_SUSPENDED = 'VENDOR_SUSPENDED',
  VENDOR_ALREADY_EXISTS = 'VENDOR_ALREADY_EXISTS',
  INVALID_VENDOR_STATUS = 'INVALID_VENDOR_STATUS',
  VENDOR_VERIFICATION_FAILED = 'VENDOR_VERIFICATION_FAILED',

  // Product errors (5xxx)
  PRODUCT_NOT_FOUND = 'PRODUCT_NOT_FOUND',
  PRODUCT_NOT_AVAILABLE = 'PRODUCT_NOT_AVAILABLE',
  PRODUCT_OUT_OF_STOCK = 'PRODUCT_OUT_OF_STOCK',
  INSUFFICIENT_INVENTORY = 'INSUFFICIENT_INVENTORY',
  INVALID_PRODUCT_STATUS = 'INVALID_PRODUCT_STATUS',
  PRODUCT_ALREADY_EXISTS = 'PRODUCT_ALREADY_EXISTS',

  // Category errors (5.5xxx)
  CATEGORY_NOT_FOUND = 'CATEGORY_NOT_FOUND',
  CATEGORY_ALREADY_EXISTS = 'CATEGORY_ALREADY_EXISTS',
  CATEGORY_HAS_PRODUCTS = 'CATEGORY_HAS_PRODUCTS',

  // Cart errors (6xxx)
  CART_NOT_FOUND = 'CART_NOT_FOUND',
  CART_ITEM_NOT_FOUND = 'CART_ITEM_NOT_FOUND',
  CART_EXPIRED = 'CART_EXPIRED',
  CART_EMPTY = 'CART_EMPTY',
  INVALID_CART_QUANTITY = 'INVALID_CART_QUANTITY',

  // Order errors (7xxx)
  ORDER_NOT_FOUND = 'ORDER_NOT_FOUND',
  INVALID_ORDER_STATUS = 'INVALID_ORDER_STATUS',
  ORDER_CANNOT_BE_CANCELLED = 'ORDER_CANNOT_BE_CANCELLED',
  ORDER_ALREADY_SHIPPED = 'ORDER_ALREADY_SHIPPED',
  ORDER_ALREADY_DELIVERED = 'ORDER_ALREADY_DELIVERED',
  INVALID_ORDER_TRANSITION = 'INVALID_ORDER_TRANSITION',
  ORDER_FULFILLMENT_FAILED = 'ORDER_FULFILLMENT_FAILED',

  // Payment errors (8xxx)
  PAYMENT_REQUIRED = 'PAYMENT_REQUIRED',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  PAYMENT_PROCESSING_ERROR = 'PAYMENT_PROCESSING_ERROR',
  PAYMENT_ALREADY_PROCESSED = 'PAYMENT_ALREADY_PROCESSED',
  PAYMENT_METHOD_INVALID = 'PAYMENT_METHOD_INVALID',
  PAYMENT_AMOUNT_MISMATCH = 'PAYMENT_AMOUNT_MISMATCH',
  REFUND_FAILED = 'REFUND_FAILED',
  INSUFFICIENT_FUNDS = 'INSUFFICIENT_FUNDS',
  STRIPE_ERROR = 'STRIPE_ERROR',

  // Database errors (9xxx)
  DATABASE_ERROR = 'DATABASE_ERROR',
  DATABASE_CONNECTION_ERROR = 'DATABASE_CONNECTION_ERROR',
  DATABASE_TIMEOUT = 'DATABASE_TIMEOUT',
  RECORD_NOT_FOUND = 'RECORD_NOT_FOUND',
  DUPLICATE_RECORD = 'DUPLICATE_RECORD',
  FOREIGN_KEY_CONSTRAINT = 'FOREIGN_KEY_CONSTRAINT',
  UNIQUE_CONSTRAINT_VIOLATION = 'UNIQUE_CONSTRAINT_VIOLATION',
  NULL_CONSTRAINT_VIOLATION = 'NULL_CONSTRAINT_VIOLATION',

  // External service errors (10xxx)
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_SERVICE_ERROR',
  EMAIL_SERVICE_ERROR = 'EMAIL_SERVICE_ERROR',
  STORAGE_SERVICE_ERROR = 'STORAGE_SERVICE_ERROR',
  SEARCH_SERVICE_ERROR = 'SEARCH_SERVICE_ERROR',
  SMS_SERVICE_ERROR = 'SMS_SERVICE_ERROR',

  // File upload errors (11xxx)
  FILE_UPLOAD_ERROR = 'FILE_UPLOAD_ERROR',
  FILE_TOO_LARGE = 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE = 'INVALID_FILE_TYPE',
  FILE_NOT_FOUND = 'FILE_NOT_FOUND',

  // Rate limiting (12xxx)
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  TOO_MANY_REQUESTS = 'TOO_MANY_REQUESTS',

  // Resource errors (13xxx)
  RESOURCE_NOT_FOUND = 'RESOURCE_NOT_FOUND',
  RESOURCE_ALREADY_EXISTS = 'RESOURCE_ALREADY_EXISTS',
  RESOURCE_LOCKED = 'RESOURCE_LOCKED',

  // Search errors (14xxx)
  SEARCH_FAILED = 'SEARCH_FAILED',
  INVALID_SEARCH_QUERY = 'INVALID_SEARCH_QUERY',
}

/**
 * Error messages catalog
 * Maps error codes to user-friendly messages
 */
export const ErrorMessages: Record<ErrorCode, string> = {
  // Generic
  [ErrorCode.UNKNOWN_ERROR]: 'An unexpected error occurred',
  [ErrorCode.INTERNAL_SERVER_ERROR]: 'Internal server error occurred',
  [ErrorCode.BAD_REQUEST]: 'Invalid request',
  [ErrorCode.NOT_FOUND]: 'Resource not found',
  [ErrorCode.CONFLICT]: 'Resource conflict',
  [ErrorCode.VALIDATION_ERROR]: 'Validation failed',
  [ErrorCode.BUSINESS_RULE_VIOLATION]: 'Business rule violation',
  [ErrorCode.INVALID_OPERATION]: 'Invalid operation',

  // Auth
  [ErrorCode.UNAUTHORIZED]: 'Unauthorized access',
  [ErrorCode.FORBIDDEN]: 'Access forbidden',
  [ErrorCode.INSUFFICIENT_PERMISSIONS]: 'Insufficient permissions',
  [ErrorCode.INVALID_TOKEN]: 'Invalid authentication token',
  [ErrorCode.TOKEN_EXPIRED]: 'Authentication token expired',
  [ErrorCode.INVALID_CREDENTIALS]: 'Invalid credentials',
  [ErrorCode.ACCOUNT_DISABLED]: 'Account is disabled',
  [ErrorCode.EMAIL_NOT_VERIFIED]: 'Email not verified',
  [ErrorCode.SESSION_EXPIRED]: 'Session expired',

  // User
  [ErrorCode.USER_NOT_FOUND]: 'User not found',
  [ErrorCode.USER_ALREADY_EXISTS]: 'User already exists',
  [ErrorCode.USER_PROFILE_INCOMPLETE]: 'User profile is incomplete',
  [ErrorCode.INVALID_USER_STATUS]: 'Invalid user status',

  // Vendor
  [ErrorCode.VENDOR_NOT_FOUND]: 'Vendor not found',
  [ErrorCode.VENDOR_NOT_VERIFIED]: 'Vendor not verified',
  [ErrorCode.VENDOR_SUSPENDED]: 'Vendor account suspended',
  [ErrorCode.VENDOR_ALREADY_EXISTS]: 'Vendor already exists',
  [ErrorCode.INVALID_VENDOR_STATUS]: 'Invalid vendor status',
  [ErrorCode.VENDOR_VERIFICATION_FAILED]: 'Vendor verification failed',

  // Product
  [ErrorCode.PRODUCT_NOT_FOUND]: 'Product not found',
  [ErrorCode.PRODUCT_NOT_AVAILABLE]: 'Product not available',
  [ErrorCode.PRODUCT_OUT_OF_STOCK]: 'Product out of stock',
  [ErrorCode.INSUFFICIENT_INVENTORY]: 'Insufficient inventory',
  [ErrorCode.INVALID_PRODUCT_STATUS]: 'Invalid product status',
  [ErrorCode.PRODUCT_ALREADY_EXISTS]: 'Product already exists',

  // Category
  [ErrorCode.CATEGORY_NOT_FOUND]: 'Category not found',
  [ErrorCode.CATEGORY_ALREADY_EXISTS]: 'Category already exists',
  [ErrorCode.CATEGORY_HAS_PRODUCTS]: 'Category has associated products',

  // Cart
  [ErrorCode.CART_NOT_FOUND]: 'Cart not found',
  [ErrorCode.CART_ITEM_NOT_FOUND]: 'Cart item not found',
  [ErrorCode.CART_EXPIRED]: 'Cart expired',
  [ErrorCode.CART_EMPTY]: 'Cart is empty',
  [ErrorCode.INVALID_CART_QUANTITY]: 'Invalid cart quantity',

  // Order
  [ErrorCode.ORDER_NOT_FOUND]: 'Order not found',
  [ErrorCode.INVALID_ORDER_STATUS]: 'Invalid order status',
  [ErrorCode.ORDER_CANNOT_BE_CANCELLED]: 'Order cannot be cancelled',
  [ErrorCode.ORDER_ALREADY_SHIPPED]: 'Order already shipped',
  [ErrorCode.ORDER_ALREADY_DELIVERED]: 'Order already delivered',
  [ErrorCode.INVALID_ORDER_TRANSITION]: 'Invalid order status transition',
  [ErrorCode.ORDER_FULFILLMENT_FAILED]: 'Order fulfillment failed',

  // Payment
  [ErrorCode.PAYMENT_REQUIRED]: 'Payment required',
  [ErrorCode.PAYMENT_FAILED]: 'Payment failed',
  [ErrorCode.PAYMENT_PROCESSING_ERROR]: 'Payment processing error',
  [ErrorCode.PAYMENT_ALREADY_PROCESSED]: 'Payment already processed',
  [ErrorCode.PAYMENT_METHOD_INVALID]: 'Invalid payment method',
  [ErrorCode.PAYMENT_AMOUNT_MISMATCH]: 'Payment amount mismatch',
  [ErrorCode.REFUND_FAILED]: 'Refund failed',
  [ErrorCode.INSUFFICIENT_FUNDS]: 'Insufficient funds',
  [ErrorCode.STRIPE_ERROR]: 'Stripe payment error',

  // Database
  [ErrorCode.DATABASE_ERROR]: 'Database error',
  [ErrorCode.DATABASE_CONNECTION_ERROR]: 'Database connection error',
  [ErrorCode.DATABASE_TIMEOUT]: 'Database operation timeout',
  [ErrorCode.RECORD_NOT_FOUND]: 'Record not found',
  [ErrorCode.DUPLICATE_RECORD]: 'Duplicate record',
  [ErrorCode.FOREIGN_KEY_CONSTRAINT]: 'Foreign key constraint violation',
  [ErrorCode.UNIQUE_CONSTRAINT_VIOLATION]: 'Unique constraint violation',
  [ErrorCode.NULL_CONSTRAINT_VIOLATION]: 'Required field missing',

  // External services
  [ErrorCode.EXTERNAL_SERVICE_ERROR]: 'External service error',
  [ErrorCode.EMAIL_SERVICE_ERROR]: 'Email service error',
  [ErrorCode.STORAGE_SERVICE_ERROR]: 'Storage service error',
  [ErrorCode.SEARCH_SERVICE_ERROR]: 'Search service error',
  [ErrorCode.SMS_SERVICE_ERROR]: 'SMS service error',

  // File upload
  [ErrorCode.FILE_UPLOAD_ERROR]: 'File upload error',
  [ErrorCode.FILE_TOO_LARGE]: 'File too large',
  [ErrorCode.INVALID_FILE_TYPE]: 'Invalid file type',
  [ErrorCode.FILE_NOT_FOUND]: 'File not found',

  // Rate limiting
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 'Rate limit exceeded',
  [ErrorCode.TOO_MANY_REQUESTS]: 'Too many requests',

  // Resource
  [ErrorCode.RESOURCE_NOT_FOUND]: 'Resource not found',
  [ErrorCode.RESOURCE_ALREADY_EXISTS]: 'Resource already exists',
  [ErrorCode.RESOURCE_LOCKED]: 'Resource is locked',

  // Search
  [ErrorCode.SEARCH_FAILED]: 'Search operation failed',
  [ErrorCode.INVALID_SEARCH_QUERY]: 'Invalid search query',
};
