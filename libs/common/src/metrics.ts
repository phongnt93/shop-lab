import { createServer } from 'node:http';
import type { NextFunction, Request, Response } from 'express';
import { Counter, Histogram, Registry, collectDefaultMetrics } from 'prom-client';

export const registry = new Registry();
collectDefaultMetrics({ register: registry });

const httpDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
  registers: [registry],
});

export const ordersCreated = new Counter({
  name: 'shop_orders_created_total',
  help: 'Total orders created by the order service',
  registers: [registry],
});

export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const end = httpDuration.startTimer();
  res.on('finish', () => {
    end({
      method: req.method,
      route: req.route?.path ?? req.baseUrl ?? req.path,
      status: String(res.statusCode),
    });
  });
  next();
}

// Metrics/health live on a dedicated port that is excluded from the Istio
// sidecar, so Prometheus can scrape without mTLS and probes bypass the mesh.
export function startSidecarServer(port = Number(process.env.METRICS_PORT ?? 9464)) {
  const server = createServer(async (req, res) => {
    if (req.url === '/healthz' || req.url === '/readyz') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok' }));
      return;
    }
    if (req.url === '/metrics') {
      res.writeHead(200, { 'content-type': registry.contentType });
      res.end(await registry.metrics());
      return;
    }
    res.writeHead(404, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ statusCode: 404, message: 'not found' }));
  });
  server.listen(port, () => {
    console.log(JSON.stringify({ event: 'sidecar-server-listening', port }));
  });
  return server;
}
