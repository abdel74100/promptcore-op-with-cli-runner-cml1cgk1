import { Module } from '@nestjs/common';
import { CheckoutController } from './checkout.controller';
import { CheckoutService } from './checkout.service';
import { PrismaModule } from '../prisma/prisma.module';
import { CartService } from '../cart/cart.service';
import { CouponsService } from '../coupons/coupons.service';
import { StripeService } from '../payments/stripe.service';

@Module({
  imports: [PrismaModule],
  controllers: [CheckoutController],
  providers: [CheckoutService, CartService, CouponsService, StripeService],
  exports: [CheckoutService],
})
export class CheckoutModule {}
