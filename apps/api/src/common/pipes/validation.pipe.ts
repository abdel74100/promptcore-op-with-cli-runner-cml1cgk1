import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
} from '@nestjs/common';
import { validate, ValidationError } from 'class-validator';
import { plainToInstance } from 'class-transformer';

/**
 * Custom Validation Pipe
 * 
 * Provides detailed validation with class-validator and class-transformer
 * - Transforms plain objects to class instances
 * - Validates using decorators
 * - Strips unknown properties (whitelist)
 * - Prevents non-whitelisted properties (forbidNonWhitelisted)
 * - Provides detailed error messages
 */
@Injectable()
export class CustomValidationPipe implements PipeTransform<any> {
  async transform(value: any, metadata: ArgumentMetadata): Promise<any> {
    const { metatype } = metadata;

    if (!metatype || !this.toValidate(metatype)) {
      return value;
    }

    // Transform plain object to class instance
    const object = plainToInstance(metatype, value, {
      enableImplicitConversion: true,
      excludeExtraneousValues: false,
    });

    // Validate the object
    const errors = await validate(object, {
      whitelist: true, // Strip properties that don't have decorators
      forbidNonWhitelisted: true, // Throw error if non-whitelisted properties exist
      forbidUnknownValues: true,
      skipMissingProperties: false,
      validationError: {
        target: false, // Don't expose the entire target object
        value: false, // Don't expose the value in error
      },
    });

    if (errors.length > 0) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'VALIDATION_ERROR',
        message: 'Validation failed',
        errors: this.formatErrors(errors),
      });
    }

    return object;
  }

  private toValidate(metatype: Function): boolean {
    const types: Function[] = [String, Boolean, Number, Array, Object];
    return !types.includes(metatype);
  }

  private formatErrors(errors: ValidationError[]): any[] {
    return errors.map((error) => this.mapError(error));
  }

  private mapError(error: ValidationError): any {
    if (error.children && error.children.length > 0) {
      // Handle nested validation errors
      return {
        field: error.property,
        children: error.children.map((childError) => this.mapError(childError)),
      };
    }

    return {
      field: error.property,
      errors: error.constraints ? Object.values(error.constraints) : [],
      ...(error.value !== undefined && { receivedValue: error.value }),
    };
  }
}
