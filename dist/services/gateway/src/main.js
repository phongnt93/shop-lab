"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const core_1 = require("@nestjs/core");
const common_1 = require("../../../libs/common/src/index.js");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const node_path_1 = require("node:path");
const app_module_1 = require("./app.module");
const auth_middleware_1 = require("./auth.middleware");
const proxy_1 = require("./proxy");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.set('trust proxy', true);
    (0, common_1.setupApp)(app);
    app.useStaticAssets((0, node_path_1.join)(process.cwd(), 'public'));
    app.use((0, express_rate_limit_1.default)({
        windowMs: 60_000,
        limit: Number(process.env.RATE_LIMIT_PER_MIN ?? 120),
        standardHeaders: 'draft-7',
        legacyHeaders: false,
    }));
    app.use((0, auth_middleware_1.createAuthMiddleware)((0, common_1.env)('JWT_SECRET')));
    (0, proxy_1.mountProxies)(app);
    const port = Number(process.env.PORT ?? 8080);
    await app.listen(port);
    console.log(JSON.stringify({ svc: 'gateway', event: 'listening', port }));
}
bootstrap();
