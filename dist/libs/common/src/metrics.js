"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ordersCreated = exports.registry = void 0;
exports.metricsMiddleware = metricsMiddleware;
exports.startSidecarServer = startSidecarServer;
const node_http_1 = require("node:http");
const prom_client_1 = require("prom-client");
exports.registry = new prom_client_1.Registry();
(0, prom_client_1.collectDefaultMetrics)({ register: exports.registry });
const httpDuration = new prom_client_1.Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
    registers: [exports.registry],
});
exports.ordersCreated = new prom_client_1.Counter({
    name: 'shop_orders_created_total',
    help: 'Total orders created by the order service',
    registers: [exports.registry],
});
function metricsMiddleware(req, res, next) {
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
function startSidecarServer(port = Number(process.env.METRICS_PORT ?? 9464)) {
    const server = (0, node_http_1.createServer)(async (req, res) => {
        if (req.url === '/healthz' || req.url === '/readyz') {
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify({ status: 'ok' }));
            return;
        }
        if (req.url === '/metrics') {
            res.writeHead(200, { 'content-type': exports.registry.contentType });
            res.end(await exports.registry.metrics());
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
