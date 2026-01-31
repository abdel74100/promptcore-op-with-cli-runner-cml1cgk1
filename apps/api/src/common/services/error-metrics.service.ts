import { Injectable, Logger } from '@nestjs/common';

/**
 * Error metric data structure
 */
export interface ErrorMetric {
  timestamp: Date;
  errorType: string;
  errorCode: string;
  statusCode: number;
  path: string;
  method: string;
  userId?: string;
  duration?: number;
}

/**
 * Aggregated error statistics
 */
export interface ErrorStatistics {
  totalErrors: number;
  errorsByType: Record<string, number>;
  errorsByStatusCode: Record<number, number>;
  errorsByPath: Record<string, number>;
  errorRate: number;
  lastErrors: ErrorMetric[];
  timeWindow: string;
}

/**
 * Error Metrics Service
 * 
 * Tracks and aggregates error metrics for monitoring and alerting
 * In production, this would typically be replaced with a proper metrics service
 * like Prometheus, CloudWatch, or Datadog
 */
@Injectable()
export class ErrorMetricsService {
  private readonly logger = new Logger(ErrorMetricsService.name);
  private readonly errors: ErrorMetric[] = [];
  private readonly maxStoredErrors = parseInt(
    process.env.MAX_STORED_ERRORS || '1000',
    10,
  );
  private readonly metricsWindow = parseInt(
    process.env.METRICS_WINDOW_MS || '3600000',
    10,
  ); // 1 hour default

  /**
   * Record an error occurrence
   */
  recordError(metric: ErrorMetric): void {
    this.errors.push(metric);

    // Keep only recent errors to prevent memory issues
    if (this.errors.length > this.maxStoredErrors) {
      this.errors.shift();
    }

    // Log critical errors
    if (metric.statusCode >= 500) {
      this.logger.warn(
        `Critical error recorded: ${metric.errorType} at ${metric.path}`,
      );
    }
  }

  /**
   * Get error statistics for a time window
   */
  getStatistics(windowMs?: number): ErrorStatistics {
    const window = windowMs || this.metricsWindow;
    const cutoffTime = new Date(Date.now() - window);
    
    const recentErrors = this.errors.filter(
      (error) => error.timestamp >= cutoffTime,
    );

    const errorsByType: Record<string, number> = {};
    const errorsByStatusCode: Record<number, number> = {};
    const errorsByPath: Record<string, number> = {};

    recentErrors.forEach((error) => {
      // Count by type
      errorsByType[error.errorType] = (errorsByType[error.errorType] || 0) + 1;

      // Count by status code
      errorsByStatusCode[error.statusCode] =
        (errorsByStatusCode[error.statusCode] || 0) + 1;

      // Count by path
      errorsByPath[error.path] = (errorsByPath[error.path] || 0) + 1;
    });

    // Calculate error rate (errors per minute)
    const errorRate = (recentErrors.length / (window / 60000)).toFixed(2);

    return {
      totalErrors: recentErrors.length,
      errorsByType,
      errorsByStatusCode,
      errorsByPath,
      errorRate: parseFloat(errorRate),
      lastErrors: recentErrors.slice(-10), // Last 10 errors
      timeWindow: `${window / 60000} minutes`,
    };
  }

  /**
   * Get error count for specific status code
   */
  getErrorCountByStatus(statusCode: number, windowMs?: number): number {
    const window = windowMs || this.metricsWindow;
    const cutoffTime = new Date(Date.now() - window);

    return this.errors.filter(
      (error) =>
        error.statusCode === statusCode && error.timestamp >= cutoffTime,
    ).length;
  }

  /**
   * Get error count for specific path
   */
  getErrorCountByPath(path: string, windowMs?: number): number {
    const window = windowMs || this.metricsWindow;
    const cutoffTime = new Date(Date.now() - window);

    return this.errors.filter(
      (error) => error.path === path && error.timestamp >= cutoffTime,
    ).length;
  }

  /**
   * Check if error rate exceeds threshold
   */
  isErrorRateHigh(threshold: number = 10): boolean {
    const stats = this.getStatistics();
    return stats.errorRate > threshold;
  }

  /**
   * Get top error paths
   */
  getTopErrorPaths(limit: number = 10): Array<{ path: string; count: number }> {
    const stats = this.getStatistics();
    return Object.entries(stats.errorsByPath)
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  /**
   * Clear old errors beyond retention period
   */
  cleanupOldErrors(retentionMs?: number): number {
    const retention = retentionMs || this.metricsWindow * 2;
    const cutoffTime = new Date(Date.now() - retention);
    
    const initialLength = this.errors.length;
    let index = 0;
    
    while (index < this.errors.length && this.errors[index].timestamp < cutoffTime) {
      index++;
    }
    
    if (index > 0) {
      this.errors.splice(0, index);
      this.logger.debug(`Cleaned up ${index} old error metrics`);
    }
    
    return initialLength - this.errors.length;
  }

  /**
   * Get health status based on error metrics
   */
  getHealthStatus(): {
    status: 'healthy' | 'degraded' | 'unhealthy';
    errorRate: number;
    criticalErrors: number;
    message: string;
  } {
    const stats = this.getStatistics();
    const criticalErrors = this.getErrorCountByStatus(500);

    if (criticalErrors > 10 || stats.errorRate > 20) {
      return {
        status: 'unhealthy',
        errorRate: stats.errorRate,
        criticalErrors,
        message: 'High error rate detected',
      };
    }

    if (criticalErrors > 5 || stats.errorRate > 10) {
      return {
        status: 'degraded',
        errorRate: stats.errorRate,
        criticalErrors,
        message: 'Elevated error rate',
      };
    }

    return {
      status: 'healthy',
      errorRate: stats.errorRate,
      criticalErrors,
      message: 'Error rate within normal range',
    };
  }

  /**
   * Export metrics for external monitoring systems
   */
  exportMetrics(): Record<string, any> {
    const stats = this.getStatistics();
    const health = this.getHealthStatus();

    return {
      timestamp: new Date().toISOString(),
      health: health.status,
      metrics: {
        total_errors: stats.totalErrors,
        error_rate_per_minute: stats.errorRate,
        critical_errors: this.getErrorCountByStatus(500),
        client_errors: this.getErrorCountByStatus(400),
        not_found_errors: this.getErrorCountByStatus(404),
      },
      top_error_paths: this.getTopErrorPaths(5),
      time_window: stats.timeWindow,
    };
  }

  /**
   * Reset all metrics (useful for testing)
   */
  reset(): void {
    this.errors.length = 0;
    this.logger.debug('Error metrics reset');
  }
}
