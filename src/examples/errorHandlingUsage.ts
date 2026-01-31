/**
 * Error Handling Usage Examples
 * 
 * This file demonstrates how to use the centralized error handling system.
 * These are examples only - integrate these patterns into your actual controllers and services.
 */

import { Request, Response, NextFunction } from 'express';
import { 
  BadRequestError, 
  NotFoundError, 
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  ValidationError,
  InternalServerError
} from '../utils/errors';
import { asyncHandler } from '../middleware/errorHandler';
import { successResponse } from '../utils/response';

/**
 * Example 1: Using specific error classes in controllers
 */
export const getUserById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  // Validate input
  if (!id) {
    throw new BadRequestError('User ID is required');
  }

  // Simulate database query
  const user = null; // await userService.findById(id);

  if (!user) {
    throw new NotFoundError('User', id);
  }

  successResponse(res, user, 'User retrieved successfully');
});

/**
 * Example 2: Validation errors with field details
 */
export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, username } = req.body;

  const errors: Record<string, string[]> = {};

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = ['Invalid email format'];
  }

  if (!password || password.length < 8) {
    errors.password = ['Password must be at least 8 characters'];
  }

  if (!username || username.length < 3) {
    errors.username = ['Username must be at least 3 characters'];
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError(errors);
  }

  // Check for existing user
  const existingUser = null; // await userService.findByEmail(email);
  if (existingUser) {
    throw new ConflictError('User with this email already exists', 'USER_EXISTS');
  }

  // Create user logic here
  const newUser = { id: '1', email, username };

  successResponse(res, newUser, 'User created successfully', 201);
});

/**
 * Example 3: Authentication errors
 */
export const protectedRoute = asyncHandler(async (req: Request, res: Response) => {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    throw new UnauthorizedError('Authentication token is required');
  }

  // Simulate token verification
  const isValidToken = false; // await authService.verifyToken(token);
  if (!isValidToken) {
    throw new UnauthorizedError('Invalid or expired token');
  }

  successResponse(res, { message: 'Access granted' });
});

/**
 * Example 4: Authorization errors
 */
export const adminOnlyRoute = asyncHandler(async (req: Request, res: Response) => {
  // Simulate user from auth middleware
  const userRole = 'user'; // req.user?.role

  if (userRole !== 'admin') {
    throw new ForbiddenError('Admin access required');
  }

  successResponse(res, { message: 'Admin access granted' });
});

/**
 * Example 5: Database errors
 */
export const databaseOperation = asyncHandler(async (req: Request, res: Response) => {
  try {
    // Simulate database operation
    // const result = await prisma.user.create({ data });
    throw new Error('Database connection failed');
  } catch (error) {
    if (error instanceof Error) {
      throw new InternalServerError(
        'Database operation failed',
        'DB_ERROR',
        { originalError: error.message }
      );
    }
    throw error;
  }
});

/**
 * Example 6: Service layer error handling
 */
export class UserService {
  async findById(id: string) {
    if (!id) {
      throw new BadRequestError('User ID is required');
    }

    // Simulate database query
    const user = null; // await prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundError('User', id);
    }

    return user;
  }

  async updateUser(id: string, data: any) {
    const user = await this.findById(id);

    try {
      // Simulate update
      // const updated = await prisma.user.update({ where: { id }, data });
      return user;
    } catch (error) {
      throw new InternalServerError('Failed to update user', 'UPDATE_FAILED');
    }
  }

  async deleteUser(id: string) {
    const user = await this.findById(id);

    // Check if user can be deleted
    const hasActiveOrders = false; // await orderService.hasActiveOrders(id);
    if (hasActiveOrders) {
      throw new ConflictError(
        'Cannot delete user with active orders',
        'USER_HAS_ORDERS'
      );
    }

    try {
      // Simulate delete
      // await prisma.user.delete({ where: { id } });
      return { success: true };
    } catch (error) {
      throw new InternalServerError('Failed to delete user', 'DELETE_FAILED');
    }
  }
}

/**
 * Example 7: Middleware with error handling
 */
export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    throw new UnauthorizedError('Authentication required');
  }

  // Verify token logic here
  next();
};

/**
 * Example 8: Async validation with custom errors
 */
export const validateUniqueEmail = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email } = req.body;

    if (!email) {
      throw new BadRequestError('Email is required');
    }

    // Check database
    const exists = false; // await userService.emailExists(email);
    if (exists) {
      throw new ConflictError('Email already in use', 'EMAIL_EXISTS');
    }

    next();
  }
);

/**
 * Example 9: Batch operation with detailed errors
 */
export const batchCreateUsers = asyncHandler(async (req: Request, res: Response) => {
  const { users } = req.body;

  if (!Array.isArray(users) || users.length === 0) {
    throw new BadRequestError('Users array is required and must not be empty');
  }

  if (users.length > 100) {
    throw new BadRequestError('Cannot create more than 100 users at once');
  }

  const results: any[] = [];
  const errors: any[] = [];

  for (let i = 0; i < users.length; i++) {
    try {
      // Validate and create each user
      const user = users[i];
      if (!user.email || !user.username) {
        errors.push({
          index: i,
          error: 'Missing required fields',
          user,
        });
        continue;
      }
      // Create user logic
      results.push({ id: `user_${i}`, ...user });
    } catch (error) {
      errors.push({
        index: i,
        error: error instanceof Error ? error.message : 'Unknown error',
        user: users[i],
      });
    }
  }

  if (errors.length === users.length) {
    throw new ValidationError({
      batch: ['All users failed validation'],
      details: errors,
    });
  }

  successResponse(res, {
    created: results.length,
    failed: errors.length,
    results,
    errors: errors.length > 0 ? errors : undefined,
  }, 'Batch operation completed');
});

/**
 * Example 10: File upload with custom errors
 */
export const uploadFile = asyncHandler(async (req: Request, res: Response) => {
  const file = (req as any).file;

  if (!file) {
    throw new BadRequestError('No file uploaded');
  }

  const maxSize = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSize) {
    throw new BadRequestError('File size exceeds 5MB limit');
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.mimetype)) {
    throw new BadRequestError(
      'Invalid file type. Only JPEG, PNG, and WebP are allowed'
    );
  }

  // File upload logic here
  successResponse(res, { fileId: 'file_123', url: '/uploads/file.jpg' });
});
