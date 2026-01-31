import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { ErrorMetricsService } from '../common/services/error-metrics.service';

/**
 * Health controller for error monitoring
 * Provides endpoints for checking error rates and system health
 */
@ApiTags('health')
@Controller('health')
export class HealthErrorController {
  constructor(private readonly errorMetrics: ErrorMetricsService) {}

  @Get('errors')
  @Public()
  @ApiOperation({ summary: 'Get error metrics and statistics' })
  @ApiResponse({
    status: 200,
    description: 'Error metrics retrieved successfully',
  })
  getErrorMetrics() {
    return this.errorMetrics.getMetrics();
  }

  @Get('errors/summary')
  @Public()
  @ApiOperation({ summary: 'Get error summary' })
  @ApiResponse({ status: 200, description: 'Error summary' })
  getErrorSummary() {
    return this.errorMetrics.getSummary();
  }

  @Get('errors/recent')
  @Public()
  @ApiOperation({ summary: 'Get recent errors' })
  @ApiResponse({ status: 200, description: 'Recent errors' })
  getRecentErrors() {
    return {
      errors: this.errorMetrics.getRecentErrors(20),
      timestamp: new Date().toISOString(),
    };
  }
}
