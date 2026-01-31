import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Base custom exception class for application-specific errors
 */
export class BaseException extends HttpException {
  public readonly errorCode: string;
  public readonly details?: any;
  public readonly timestamp: string;

  constructor(
    message: string,
    status: HttpStatus,
    errorCode: string,
    details?: any,
  ) {
    super(message, status);
    this.errorCode = errorCode;
    this.details = details;
    this.timestamp = new Date().toISOString();
    this.name = this.constructor.name;

    // Ensure proper prototype chain for instanceof checks
    Object.setPrototypeOf(this, new.target.prototype);
  }

  toJSON() {
    return {
      statusCode: this.getStatus(),
      errorCode: this.errorCode,
      message: this.message,
      details: this.details,
      timestamp: this.timestamp,
    };
  }
}
