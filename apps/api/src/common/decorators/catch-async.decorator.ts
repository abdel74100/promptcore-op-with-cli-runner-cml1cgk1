/**
 * Decorator to catch async errors and pass them to NestJS exception filters
 * Useful for handling promise rejections in route handlers
 * 
 * @example
 * ```typescript
 * @CatchAsync()
 * async createUser(@Body() dto: CreateUserDto) {
 *   return await this.userService.create(dto);
 * }
 * ```
 */
export function CatchAsync(): MethodDecorator {
  return function (
    target: any,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      try {
        return await originalMethod.apply(this, args);
      } catch (error) {
        throw error;
      }
    };

    return descriptor;
  };
}

/**
 * Decorator to catch async errors with a custom error handler
 * 
 * @param errorHandler - Custom function to handle errors
 * 
 * @example
 * ```typescript
 * @CatchAsyncWithHandler((error) => {
 *   console.error('Custom error handling', error);
 *   throw new BadRequestException('Custom message');
 * })
 * async updateUser(@Body() dto: UpdateUserDto) {
 *   return await this.userService.update(dto);
 * }
 * ```
 */
export function CatchAsyncWithHandler(
  errorHandler: (error: Error) => void | never,
): MethodDecorator {
  return function (
    target: any,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      try {
        return await originalMethod.apply(this, args);
      } catch (error) {
        errorHandler(error);
        throw error;
      }
    };

    return descriptor;
  };
}
