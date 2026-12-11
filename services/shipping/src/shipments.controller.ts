import { Body, Controller, Get, NotFoundException, Param, Post } from '@nestjs/common';
import { CreateShipmentDto } from './dto';
import { ShippingService } from './shipping.service';

@Controller('shipments')
export class ShipmentsController {
  constructor(private readonly shipping: ShippingService) {}

  @Post()
  create(@Body() dto: CreateShipmentDto) {
    return this.shipping.create(dto);
  }

  @Get(':orderId')
  async get(@Param('orderId') orderId: string) {
    const shipment = await this.shipping.get(orderId);
    if (!shipment) throw new NotFoundException(`shipment for order ${orderId} not found`);
    return shipment;
  }
}
