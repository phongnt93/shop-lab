"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupApp = setupApp;
const common_1 = require("@nestjs/common");
const metrics_1 = require("./metrics");
function setupApp(app, metricsPort) {
    app.use(metrics_1.metricsMiddleware);
    app.useGlobalPipes(new common_1.ValidationPipe({ whitelist: true, transform: true }));
    app.enableShutdownHooks();
    (0, metrics_1.startSidecarServer)(metricsPort);
}
