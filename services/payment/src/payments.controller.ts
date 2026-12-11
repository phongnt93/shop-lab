import { Body, Controller, Get, NotFoundException, Param, Post } from '@nestjs/common';
import { ChargeDto } from './dto';
import { PaymentService } from './payment.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentService) {}

  @Post('charge')
  charge(@Body() dto: ChargeDto) {
    return this.payments.charge(dto);
  }

  @Get(':orderId')
  async get(@Param('orderId') orderId: string) {
    const payment = await this.payments.get(orderId);
    if (!payment) throw new NotFoundException(`payment for order ${orderId} not found`);
    return payment;
  }
}
