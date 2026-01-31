import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getApiInfo() {
    return {
      name: 'E-commerce API',
      version: '1.0.0',
      description: 'Multi-vendor e-commerce platform API with NestJS and Fastify',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }
}
