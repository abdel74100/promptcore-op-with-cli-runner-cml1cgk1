import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from './auth/decorators';

@ApiTags('root')
@Controller()
export class AppController {
  @Public()
  @Get()
  @ApiOperation({ summary: 'Get API information' })
  @ApiResponse({ status: 200, description: 'API information' })
  getRoot() {
    return {
      name: 'E-commerce API',
      version: '1.0.0',
      description: 'Multi-vendor e-commerce platform API',
      documentation: '/api/docs',
      health: '/api/health',
    };
  }
}
