import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { setupApp } from '@shop/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setupApp(app);
  const port = Number(process.env.PORT ?? 3006);
  await app.listen(port);
  console.log(JSON.stringify({ svc: 'shipping', event: 'listening', port }));
}
bootstrap();
