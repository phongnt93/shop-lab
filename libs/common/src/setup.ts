import { INestApplication, ValidationPipe } from '@nestjs/common';
import { metricsMiddleware, startSidecarServer } from './metrics';

export function setupApp(app: INestApplication, metricsPort?: number): void {
  app.use(metricsMiddleware);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableShutdownHooks();
  startSidecarServer(metricsPort);
}
