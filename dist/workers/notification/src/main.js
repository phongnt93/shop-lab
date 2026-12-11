"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const core_1 = require("@nestjs/core");
const common_1 = require("../../../libs/common/src/index.js");
const app_module_1 = require("./app.module");
async function bootstrap() {
    await core_1.NestFactory.createApplicationContext(app_module_1.AppModule, { logger: ['log', 'warn', 'error'] });
    (0, common_1.startSidecarServer)();
    console.log(JSON.stringify({ svc: 'notification-worker', event: 'started' }));
}
bootstrap();
