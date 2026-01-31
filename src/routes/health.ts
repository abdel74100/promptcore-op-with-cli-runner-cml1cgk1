import { Router, Request, Response } from 'express';
import { successResponse } from '../utils/response';
import { asyncHandler } from '../middleware';

const router = Router();

router.get('/health', asyncHandler(async (_req: Request, res: Response) => {
  successResponse(res, {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    memory: {
      used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
      unit: 'MB',
    },
  });
}));

router.get('/ready', asyncHandler(async (_req: Request, res: Response) => {
  successResponse(res, {
    status: 'ready',
    timestamp: new Date().toISOString(),
  });
}));

export default router;
