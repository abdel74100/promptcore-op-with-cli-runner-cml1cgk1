import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';

export interface RequestLogData {
  method: string;
  url: string;
  path: string;
  ip: string;
  userAgent: string;
  statusCode?: number;
  responseTime?: number;
  contentLength?: number;
}

/**
 * Request logging middleware with response time tracking
 * Logs all incoming requests and their completion with timing information
 */
export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const startTime = Date.now();

  const logData: RequestLogData = {
    method: req.method,
    url: req.originalUrl || req.url,
    path: req.path,
    ip: req.ip || req.socket.remoteAddress || 'unknown',
    userAgent: req.get('user-agent') || 'unknown',
  };

  // Log incoming request
  logger.info(`Incoming request: ${logData.method} ${logData.path}`, {
    ip: logData.ip,
    userAgent: logData.userAgent,
  });

  // Capture the original end function
  const originalEnd = res.end;

  // Override res.end to capture response timing
  res.end = function (
    ...args: Parameters<typeof originalEnd>
  ): ReturnType<typeof originalEnd> {
    const responseTime = Date.now() - startTime;
    
    logData.statusCode = res.statusCode;
    logData.responseTime = responseTime;
    logData.contentLength = parseInt(res.get('content-length') || '0', 10);

    // Log response with timing
    const logLevel = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    const logMessage = `Response: ${logData.method} ${logData.path} - ${logData.statusCode} - ${responseTime}ms`;
    
    logger[logLevel](logMessage, {
      statusCode: logData.statusCode,
      responseTime: logData.responseTime,
      contentLength: logData.contentLength,
    });

    // Call the original end function
    return originalEnd.apply(res, args);
  } as typeof res.end;

  next();
};

/**
 * Add response time header to all responses
 */
export const responseTimeHeader = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const startTime = Date.now();

  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    res.setHeader('X-Response-Time', `${responseTime}ms`);
  });

  next();
};

export default requestLogger;
