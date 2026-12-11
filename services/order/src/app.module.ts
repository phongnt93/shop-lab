import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthController, KafkaPublisher, typeormOptions } from '@shop/common';
import { ClientsService } from './clients.service';
import { Order } from './order.entity';
import { OrdersController } from './orders.controller';
import { OrderService } from './order.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(typeormOptions('orders', [Order])),
    TypeOrmModule.forFeature([Order]),
  ],
  controllers: [OrdersController, HealthController],
  providers: [OrderService, ClientsService, KafkaPublisher],
})
export class AppModule {}
