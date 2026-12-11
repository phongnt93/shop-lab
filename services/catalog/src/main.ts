import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { setupApp } from '@shop/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setupApp(app);
  const port = Number(process.env.PORT ?? 3002);
  await app.listen(port);
  console.log(JSON.stringify({ svc: 'catalog', event: 'listening', port }));
}
bootstrap();
