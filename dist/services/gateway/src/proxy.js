"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mountProxies = mountProxies;
const common_1 = require("../../../libs/common/src/index.js");
const http_proxy_middleware_1 = require("http-proxy-middleware");
const routes = [
    ['/api/auth', 'IDENTITY_URL', '/auth'],
    ['/api/products', 'CATALOG_URL', '/products'],
    ['/api/orders', 'ORDER_URL', '/orders'],
    ['/api/inventory', 'INVENTORY_URL', '/inventory'],
    ['/api/payments', 'PAYMENT_URL', '/payments'],
    ['/api/shipments', 'SHIPPING_URL', '/shipments'],
];
function mountProxies(app) {
    for (const [mount, envName, prefix] of routes) {
        // Mounting strips the prefix from req.url, so it is added back explicitly.
        const proxy = (0, http_proxy_middleware_1.createProxyMiddleware)({
            target: (0, common_1.env)(envName),
            changeOrigin: true,
            pathRewrite: (path) => `${prefix}${path}`,
            on: {
                proxyReq: http_proxy_middleware_1.fixRequestBody,
                error: (_error, _req, res) => {
                    const response = res;
                    if (typeof response.writeHead === 'function') {
                        response.writeHead(502, { 'content-type': 'application/json' });
                        response.end(JSON.stringify({ statusCode: 502, message: 'upstream unavailable' }));
                    }
                },
            },
        });
        app.use(mount, proxy);
    }
}
