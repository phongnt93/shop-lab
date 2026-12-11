import { Module } from '@nestjs/common';
import { HealthController } from '@shop/common';

@Module({
  controllers: [HealthController],
})
export class AppModule {}
