import { Body, Controller, Get, Headers, Param, Post, UnauthorizedException } from '@nestjs/common';
import { CreateOrderDto } from './dto';
import { OrderService } from './order.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrderService) {}

  @Post()
  create(
    @Headers('x-user-id') userId: string | undefined,
    @Headers('x-user-email') email: string | undefined,
    @Body() dto: CreateOrderDto,
  ) {
    if (!userId) throw new UnauthorizedException('missing user context');
    return this.orders.create(userId, email ?? 'unknown@shop.local', dto);
  }

  @Get()
  mine(@Headers('x-user-id') userId?: string) {
    if (!userId) throw new UnauthorizedException('missing user context');
    return this.orders.listByUser(userId);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.orders.get(id);
  }
}
