import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../utils/errors';
import { PaginationParams } from '../types';

/**
 * Validate pagination query parameters
 */
export const validatePagination = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 10;

    if (page < 1) {
      throw new ValidationError('Page must be greater than 0', 'INVALID_PAGE');
    }

    if (limit < 1 || limit > 100) {
      throw new ValidationError(
        'Limit must be between 1 and 100',
        'INVALID_LIMIT'
      );
    }

    const offset = (page - 1) * limit;

    req.pagination = {
      page,
      limit,
      offset,
    } as PaginationParams;

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Validate request body has required fields
 */
export const validateRequiredFields = (fields: string[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const missingFields: string[] = [];

      for (const field of fields) {
        if (!req.body[field]) {
          missingFields.push(field);
        }
      }

      if (missingFields.length > 0) {
        throw new ValidationError(
          `Missing required fields: ${missingFields.join(', ')}`,
          'MISSING_FIELDS',
          { missingFields }
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Validate request body against schema
 */
export const validateRequest = (validator: (data: any) => boolean | string) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const result = validator(req.body);
      
      if (result === true) {
        next();
      } else {
        throw new ValidationError(
          typeof result === 'string' ? result : 'Validation failed',
          'VALIDATION_ERROR'
        );
      }
    } catch (error) {
      next(error);
    }
  };
};

declare global {
  namespace Express {
    interface Request {
      pagination?: PaginationParams;
    }
  }
}
