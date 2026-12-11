import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthController, redisProvider, typeormOptions } from '@shop/common';
import { ProductsController } from './products.controller';
import { CatalogService } from './catalog.service';
import { Product } from './product.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(typeormOptions('catalog', [Product])),
    TypeOrmModule.forFeature([Product]),
  ],
  controllers: [ProductsController, HealthController],
  providers: [CatalogService, redisProvider],
})
export class AppModule {}
