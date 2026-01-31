import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CheckoutService } from './checkout.service';
import {
  InitiateCheckoutDto,
  ApplyCouponDto,
  CalculateShippingDto,
  CreateCheckoutOrderDto,
  CheckoutSessionResponseDto,
  CheckoutSummaryResponseDto,
  ShippingOptionsResponseDto,
} from './dto';
import { Request } from 'express';

@ApiTags('checkout')
@Controller('checkout')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post('initiate')
  @ApiOperation({ summary: 'Initiate checkout session from cart' })
  @ApiResponse({
    status: 201,
    description: 'Checkout session initiated successfully',
    type: CheckoutSessionResponseDto,
  })
  async initiateCheckout(
    @Req() req: Request,
    @Body() initiateCheckoutDto: InitiateCheckoutDto,
  ): Promise<CheckoutSessionResponseDto> {
    const userId = req.user['userId'];
    return this.checkoutService.initiateCheckout(userId, initiateCheckoutDto);
  }

  @Get('session/:sessionId')
  @ApiOperation({ summary: 'Get checkout session details' })
  @ApiResponse({
    status: 200,
    description: 'Checkout session retrieved successfully',
    type: CheckoutSessionResponseDto,
  })
  async getCheckoutSession(
    @Req() req: Request,
    @Param('sessionId') sessionId: string,
  ): Promise<CheckoutSessionResponseDto> {
    const userId = req.user['userId'];
    return this.checkoutService.getCheckoutSession(sessionId, userId);
  }

  @Post('session/:sessionId/apply-coupon')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Apply coupon code to checkout session' })
  @ApiResponse({
    status: 200,
    description: 'Coupon applied successfully',
    type: CheckoutSessionResponseDto,
  })
  async applyCoupon(
    @Req() req: Request,
    @Param('sessionId') sessionId: string,
    @Body() applyCouponDto: ApplyCouponDto,
  ): Promise<CheckoutSessionResponseDto> {
    const userId = req.user['userId'];
    return this.checkoutService.applyCoupon(
      sessionId,
      userId,
      applyCouponDto.couponCode,
    );
  }

  @Post('session/:sessionId/remove-coupon')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove coupon from checkout session' })
  @ApiResponse({
    status: 200,
    description: 'Coupon removed successfully',
    type: CheckoutSessionResponseDto,
  })
  async removeCoupon(
    @Req() req: Request,
    @Param('sessionId') sessionId: string,
  ): Promise<CheckoutSessionResponseDto> {
    const userId = req.user['userId'];
    return this.checkoutService.removeCoupon(sessionId, userId);
  }

  @Post('session/:sessionId/calculate-shipping')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Calculate shipping options for checkout' })
  @ApiResponse({
    status: 200,
    description: 'Shipping options calculated successfully',
    type: ShippingOptionsResponseDto,
  })
  async calculateShipping(
    @Req() req: Request,
    @Param('sessionId') sessionId: string,
    @Body() calculateShippingDto: CalculateShippingDto,
  ): Promise<ShippingOptionsResponseDto> {
    const userId = req.user['userId'];
    return this.checkoutService.calculateShipping(
      sessionId,
      userId,
      calculateShippingDto,
    );
  }

  @Post('session/:sessionId/select-shipping')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Select shipping method for checkout' })
  @ApiResponse({
    status: 200,
    description: 'Shipping method selected successfully',
    type: CheckoutSessionResponseDto,
  })
  async selectShipping(
    @Req() req: Request,
    @Param('sessionId') sessionId: string,
    @Body() body: { shippingRateId: string },
  ): Promise<CheckoutSessionResponseDto> {
    const userId = req.user['userId'];
    
    if (!body.shippingRateId) {
      throw new BadRequestException('Shipping rate ID is required');
    }

    return this.checkoutService.selectShipping(
      sessionId,
      userId,
      body.shippingRateId,
    );
  }

  @Get('session/:sessionId/summary')
  @ApiOperation({ summary: 'Get checkout summary before payment' })
  @ApiResponse({
    status: 200,
    description: 'Checkout summary retrieved successfully',
    type: CheckoutSummaryResponseDto,
  })
  async getCheckoutSummary(
    @Req() req: Request,
    @Param('sessionId') sessionId: string,
  ): Promise<CheckoutSummaryResponseDto> {
    const userId = req.user['userId'];
    return this.checkoutService.getCheckoutSummary(sessionId, userId);
  }

  @Post('session/:sessionId/create-order')
  @ApiOperation({ summary: 'Create order and payment intent from checkout session' })
  @ApiResponse({
    status: 201,
    description: 'Order created and payment intent generated successfully',
  })
  async createOrderAndPaymentIntent(
    @Req() req: Request,
    @Param('sessionId') sessionId: string,
    @Body() createCheckoutOrderDto: CreateCheckoutOrderDto,
  ): Promise<{
    orderId: string;
    orderNumber: string;
    paymentIntentId: string;
    clientSecret: string;
    amount: number;
    currency: string;
  }> {
    const userId = req.user['userId'];
    return this.checkoutService.createOrderAndPaymentIntent(
      sessionId,
      userId,
      createCheckoutOrderDto,
    );
  }

  @Post('session/:sessionId/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel checkout session' })
  @ApiResponse({
    status: 200,
    description: 'Checkout session cancelled successfully',
  })
  async cancelCheckoutSession(
    @Req() req: Request,
    @Param('sessionId') sessionId: string,
  ): Promise<{ message: string }> {
    const userId = req.user['userId'];
    await this.checkoutService.cancelCheckoutSession(sessionId, userId);
    return { message: 'Checkout session cancelled successfully' };
  }
}
