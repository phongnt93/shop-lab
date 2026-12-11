import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthController, typeormOptions } from '@shop/common';
import { Payment } from './payment.entity';
import { PaymentsController } from './payments.controller';
import { PaymentService } from './payment.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(typeormOptions('payments', [Payment])),
    TypeOrmModule.forFeature([Payment]),
  ],
  controllers: [PaymentsController, HealthController],
  providers: [PaymentService],
})
export class AppModule {}
