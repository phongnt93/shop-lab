import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthController, typeormOptions } from '@shop/common';
import { Shipment } from './shipment.entity';
import { ShipmentsController } from './shipments.controller';
import { ShippingService } from './shipping.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(typeormOptions('shipping', [Shipment])),
    TypeOrmModule.forFeature([Shipment]),
  ],
  controllers: [ShipmentsController, HealthController],
  providers: [ShippingService],
})
export class AppModule {}
