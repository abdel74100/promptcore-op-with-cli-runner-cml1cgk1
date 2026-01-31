import express, { Application, Request, Response } from 'express';
import config from './config';
import { 
  errorHandler, 
  notFoundHandler,
  corsMiddleware, 
  helmetMiddleware, 
  compressionMiddleware, 
  requestLogger 
} from './middleware';
import logger from './utils/logger';
import healthRoutes from './routes/health';

const app: Application = express();

// Security and performance middleware (should be first)
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(compressionMiddleware);

// Request logging with response time tracking
app.use(requestLogger);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/health', healthRoutes);

// Root endpoint
app.get('/', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler - must be after all routes
app.use(notFoundHandler);

// Error handler - must be last
app.use(errorHandler);

// Start server
const server = app.listen(config.port, () => {
  logger.info(`Server is running on port ${config.port}`);
  logger.info(`Environment: ${config.env}`);
  logger.info(`Process ID: ${process.pid}`);
});

// Graceful shutdown
const shutdown = (signal: string) => {
  logger.info(`${signal} signal received: closing HTTP server`);
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: any) => {
  logger.error('Unhandled Rejection:', reason);
  process.exit(1);
});

export default app;
