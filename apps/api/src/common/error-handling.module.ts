import { Module, Global } from '@nestjs/common';
import { ErrorReporterService } from './services/error-reporter.service';
import { ErrorTrackingService } from './services/error-tracking.service';
import { ErrorMetricsService } from './services/error-metrics.service';

/**
 * Global Error Handling Module
 * 
 * Provides centralized error handling services and utilities
 * throughout the application
 */
@Global()
@Module({
  providers: [
    ErrorReporterService,
    ErrorTrackingService,
    ErrorMetricsService,
  ],
  exports: [
    ErrorReporterService,
    ErrorTrackingService,
    ErrorMetricsService,
  ],
})
export class ErrorHandlingModule {}
