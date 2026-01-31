import compression, { CompressionOptions } from 'compression';
import { Request, Response } from 'express';

/**
 * Compression middleware configuration
 * Compresses response bodies for all requests
 */

const compressionOptions: CompressionOptions = {
  // Compression level: 0 (no compression) to 9 (maximum compression)
  // Level 6 is a good balance between compression ratio and speed
  level: 6,
  
  // Only compress responses larger than 1kb
  threshold: 1024,
  
  // Filter function to decide what to compress
  filter: (req: Request, res: Response): boolean => {
    // Don't compress if client doesn't support it
    if (req.headers['x-no-compression']) {
      return false;
    }

    // Don't compress responses with Cache-Control: no-transform
    const cacheControl = res.getHeader('Cache-Control');
    if (cacheControl && typeof cacheControl === 'string' && cacheControl.includes('no-transform')) {
      return false;
    }

    // Use compression's default filter for other cases
    return compression.filter(req, res);
  },
  
  // Memory level: 1 (minimum memory) to 9 (maximum memory)
  memLevel: 8,
};

export const compressionMiddleware = compression(compressionOptions);
