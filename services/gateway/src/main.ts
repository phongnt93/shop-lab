import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { env, setupApp } from '@shop/common';
import rateLimit from 'express-rate-limit';
import { join } from 'node:path';
import { AppModule } from './app.module';
import { createAuthMiddleware } from './auth.middleware';
import { mountProxies } from './proxy';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', true);
  setupApp(app);

  app.useStaticAssets(join(process.cwd(), 'public'));

  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: Number(process.env.RATE_LIMIT_PER_MIN ?? 120),
      standardHeaders: 'draft-7',
      legacyHeaders: false,
    }),
  );
  app.use(createAuthMiddleware(env('JWT_SECRET')));
  mountProxies(app);

  const port = Number(process.env.PORT ?? 8080);
  await app.listen(port);
  console.log(JSON.stringify({ svc: 'gateway', event: 'listening', port }));
}
bootstrap();
