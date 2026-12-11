"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const core_1 = require("@nestjs/core");
const common_1 = require("../../../libs/common/src/index.js");
const app_module_1 = require("./app.module");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    (0, common_1.setupApp)(app);
    const port = Number(process.env.PORT ?? 3004);
    await app.listen(port);
    console.log(JSON.stringify({ svc: 'inventory', event: 'listening', port }));
}
bootstrap();
