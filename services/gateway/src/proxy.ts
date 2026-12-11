import { INestApplication } from '@nestjs/common';
import { env } from '@shop/common';
import { fixRequestBody, createProxyMiddleware } from 'http-proxy-middleware';

const routes: Array<[mount: string, envName: string, prefix: string]> = [
  ['/api/auth', 'IDENTITY_URL', '/auth'],
  ['/api/products', 'CATALOG_URL', '/products'],
  ['/api/orders', 'ORDER_URL', '/orders'],
  ['/api/inventory', 'INVENTORY_URL', '/inventory'],
  ['/api/payments', 'PAYMENT_URL', '/payments'],
  ['/api/shipments', 'SHIPPING_URL', '/shipments'],
];

export function mountProxies(app: INestApplication): void {
  for (const [mount, envName, prefix] of routes) {
    // Mounting strips the prefix from req.url, so it is added back explicitly.
    const proxy = createProxyMiddleware({
      target: env(envName),
      changeOrigin: true,
      pathRewrite: (path) => `${prefix}${path}`,
      on: {
        proxyReq: fixRequestBody,
        error: (_error, _req, res) => {
          const response = res as any;
          if (typeof response.writeHead === 'function') {
            response.writeHead(502, { 'content-type': 'application/json' });
            response.end(JSON.stringify({ statusCode: 502, message: 'upstream unavailable' }));
          }
        },
      },
    });
    app.use(mount, proxy as any);
  }
}
