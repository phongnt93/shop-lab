import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ReleaseDto, ReserveDto } from './dto';
import { InventoryService } from './inventory.service';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Post('reserve')
  reserve(@Body() dto: ReserveDto) {
    return this.inventory.reserve(dto);
  }

  @Post('release')
  release(@Body() dto: ReleaseDto) {
    return this.inventory.release(dto.orderId);
  }

  @Get(':productId')
  level(@Param('productId') productId: string) {
    return this.inventory.level(productId);
  }
}
