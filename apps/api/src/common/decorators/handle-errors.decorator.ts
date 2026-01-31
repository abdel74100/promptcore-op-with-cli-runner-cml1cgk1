import { Logger } from '@nestjs/common';

/**
 * Method decorator to handle and log errors
 * Automatically logs errors before re-throwing them
 * 
 * @param customMessage - Optional custom log message
 * 
 * @example
 * ```typescript
 * @HandleErrors('Failed to create user')
 * async create(@Body() dto: CreateUserDto) {
 *   return await this.userService.create(dto);
 * }
 * ```
 */
export function HandleErrors(customMessage?: string): MethodDecorator {
  return function (
    target: any,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;
    const className = target.constructor.name;
    const methodName = String(propertyKey);
    const logger = new Logger(`${className}.${methodName}`);

    descriptor.value = async function (...args: any[]) {
      try {
        return await originalMethod.apply(this, args);
      } catch (error) {
        const message =
          customMessage || `Error in ${className}.${methodName}`;
        
        logger.error(message, error instanceof Error ? error.stack : error);
        
        throw error;
      }
    };

    return descriptor;
  };
}

/**
 * Method decorator to handle errors with fallback value
 * Returns a fallback value instead of throwing
 * 
 * @param fallbackValue - Value to return when error occurs
 * @param logError - Whether to log the error (default: true)
 * 
 * @example
 * ```typescript
 * @HandleErrorsWithFallback(null, true)
 * async findOptional(id: string) {
 *   return await this.service.findById(id);
 * }
 * ```
 */
export function HandleErrorsWithFallback<T>(
  fallbackValue: T,
  logError = true,
): MethodDecorator {
  return function (
    target: any,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;
    const className = target.constructor.name;
    const methodName = String(propertyKey);
    const logger = new Logger(`${className}.${methodName}`);

    descriptor.value = async function (...args: any[]) {
      try {
        return await originalMethod.apply(this, args);
      } catch (error) {
        if (logError) {
          logger.warn(
            `Error in ${className}.${methodName}, returning fallback value`,
            error instanceof Error ? error.message : error,
          );
        }
        return fallbackValue;
      }
    };

    return descriptor;
  };
}

/**
 * Method decorator to retry on error
 * 
 * @param retries - Number of retry attempts
 * @param delay - Delay between retries in ms
 * 
 * @example
 * ```typescript
 * @RetryOnError(3, 1000)
 * async fetchExternalData() {
 *   return await this.httpService.get('https://api.example.com/data');
 * }
 * ```
 */
export function RetryOnError(
  retries: number = 3,
  delay: number = 1000,
): MethodDecorator {
  return function (
    target: any,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;
    const className = target.constructor.name;
    const methodName = String(propertyKey);
    const logger = new Logger(`${className}.${methodName}`);

    descriptor.value = async function (...args: any[]) {
      let lastError: Error;

      for (let attempt = 1; attempt <= retries; attempt++) {
        try {
          return await originalMethod.apply(this, args);
        } catch (error) {
          lastError = error instanceof Error ? error : new Error(String(error));
          
          if (attempt < retries) {
            logger.warn(
              `Attempt ${attempt}/${retries} failed in ${className}.${methodName}, retrying in ${delay}ms...`,
              lastError.message,
            );
            await new Promise((resolve) => setTimeout(resolve, delay));
          }
        }
      }

      logger.error(
        `All ${retries} attempts failed in ${className}.${methodName}`,
        lastError.stack,
      );
      
      throw lastError;
    };

    return descriptor;
  };
}
