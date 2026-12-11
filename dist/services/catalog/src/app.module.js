"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const common_2 = require("../../../libs/common/src/index.js");
const products_controller_1 = require("./products.controller");
const catalog_service_1 = require("./catalog.service");
const product_entity_1 = require("./product.entity");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({ isGlobal: true }),
            typeorm_1.TypeOrmModule.forRoot((0, common_2.typeormOptions)('catalog', [product_entity_1.Product])),
            typeorm_1.TypeOrmModule.forFeature([product_entity_1.Product]),
        ],
        controllers: [products_controller_1.ProductsController, common_2.HealthController],
        providers: [catalog_service_1.CatalogService, common_2.redisProvider],
    })
], AppModule);
