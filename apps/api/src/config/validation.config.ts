import { registerAs } from '@nestjs/config';
import { ValidationPipeOptions } from '@nestjs/common';

export interface ValidationConfig {
  // Validation behavior
  whitelist: boolean;
  forbidNonWhitelisted: boolean;
  forbidUnknownValues: boolean;
  skipMissingProperties: boolean;
  skipNullProperties: boolean;
  skipUndefinedProperties: boolean;
  
  // Transformation
  transform: boolean;
  enableImplicitConversion: boolean;
  enableCircularCheck: boolean;
  
  // Error handling
  disableErrorMessages: boolean;
  dismissDefaultMessages: boolean;
  validationError: {
    target: boolean;
    value: boolean;
  };
  
  // Strictness
  strictGroups: boolean;
  always: boolean;
  
  // Stop at first error
  stopAtFirstError: boolean;
  
  // Array validation
  validateCustomDecorators: boolean;
  
  // Get validation pipe options
  getPipeOptions(): ValidationPipeOptions;
}

export default registerAs('validation', (): ValidationConfig => {
  const isDevelopment = process.env.NODE_ENV !== 'production';
  const isTest = process.env.NODE_ENV === 'test';
  
  const config = {
    // Strip properties that do not have any decorators
    whitelist: process.env.VALIDATION_WHITELIST !== 'false',
    
    // Throw errors if non-whitelisted properties are present
    forbidNonWhitelisted: process.env.VALIDATION_FORBID_NON_WHITELISTED !== 'false',
    
    // Throw errors if unknown values are provided to enums
    forbidUnknownValues: process.env.VALIDATION_FORBID_UNKNOWN_VALUES !== 'false',
    
    // Skip validation of properties that are missing
    skipMissingProperties: process.env.VALIDATION_SKIP_MISSING === 'true',
    
    // Skip validation of properties that are null
    skipNullProperties: process.env.VALIDATION_SKIP_NULL === 'true',
    
    // Skip validation of properties that are undefined
    skipUndefinedProperties: process.env.VALIDATION_SKIP_UNDEFINED === 'true',
    
    // Automatically transform payloads to DTO instances
    transform: process.env.VALIDATION_TRANSFORM !== 'false',
    
    // Enable implicit type conversion (e.g., string to number)
    enableImplicitConversion: process.env.VALIDATION_IMPLICIT_CONVERSION !== 'false',
    
    // Enable circular reference check to prevent infinite loops
    enableCircularCheck: process.env.VALIDATION_CIRCULAR_CHECK !== 'false',
    
    // Show detailed validation error messages
    disableErrorMessages: process.env.VALIDATION_DISABLE_MESSAGES === 'true' || (!isDevelopment && !isTest),
    
    // Use custom error messages instead of default ones
    dismissDefaultMessages: false,
    
    // Validation error details
    validationError: {
      // Don't expose the target object in error responses
      target: process.env.VALIDATION_ERROR_TARGET === 'true' || isDevelopment,
      
      // Don't expose the value in error responses (security)
      value: process.env.VALIDATION_ERROR_VALUE === 'true' || isDevelopment,
    },
    
    // Always validate even when validation groups are not specified
    strictGroups: process.env.VALIDATION_STRICT_GROUPS === 'true',
    
    // Always perform validation (even for optional properties)
    always: process.env.VALIDATION_ALWAYS === 'true',
    
    // Stop validation after first error (performance optimization)
    stopAtFirstError: process.env.VALIDATION_STOP_AT_FIRST_ERROR === 'true',
    
    // Validate using custom decorators
    validateCustomDecorators: process.env.VALIDATION_CUSTOM_DECORATORS !== 'false',
    
    // Get NestJS ValidationPipe options
    getPipeOptions(): ValidationPipeOptions {
      return {
        whitelist: this.whitelist,
        forbidNonWhitelisted: this.forbidNonWhitelisted,
        forbidUnknownValues: this.forbidUnknownValues,
        skipMissingProperties: this.skipMissingProperties,
        skipNullProperties: this.skipNullProperties,
        skipUndefinedProperties: this.skipUndefinedProperties,
        transform: this.transform,
        transformOptions: {
          enableImplicitConversion: this.enableImplicitConversion,
          enableCircularCheck: this.enableCircularCheck,
          exposeDefaultValues: true,
          exposeUnsetFields: false,
          excludeExtraneousValues: false,
        },
        disableErrorMessages: this.disableErrorMessages,
        dismissDefaultMessages: this.dismissDefaultMessages,
        validationError: this.validationError,
        strictGroups: this.strictGroups,
        always: this.always,
        stopAtFirstError: this.stopAtFirstError,
        validateCustomDecorators: this.validateCustomDecorators,
      };
    },
  };
  
  return config;
});
