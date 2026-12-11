import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthController, typeormOptions } from '@shop/common';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { Reservation } from './reservation.entity';
import { StockItem } from './stock.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(typeormOptions('inventory', [StockItem, Reservation])),
    TypeOrmModule.forFeature([StockItem, Reservation]),
  ],
  controllers: [InventoryController, HealthController],
  providers: [InventoryService],
})
export class AppModule {}
