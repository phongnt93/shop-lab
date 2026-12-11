import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { startSidecarServer } from '@shop/common';
import { AppModule } from './app.module';

async function bootstrap() {
  await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'warn', 'error'] });
  startSidecarServer();
  console.log(JSON.stringify({ svc: 'notification-worker', event: 'started' }));
}
bootstrap();
