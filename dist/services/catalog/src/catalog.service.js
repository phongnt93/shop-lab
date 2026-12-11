"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CatalogService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const common_2 = require("../../../libs/common/src/index.js");
const typeorm_2 = require("typeorm");
const product_entity_1 = require("./product.entity");
const LIST_KEY = 'catalog:list';
const itemKey = (id) => `catalog:item:${id}`;
const TTL_SECONDS = 60;
let CatalogService = class CatalogService {
    products;
    redis;
    constructor(products, redis) {
        this.products = products;
        this.redis = redis;
    }
    async list() {
        const cached = await this.redis.get(LIST_KEY).catch(() => null);
        if (cached)
            return JSON.parse(cached);
        const items = await this.products.find({ order: { createdAt: 'DESC' } });
        await this.redis.setex(LIST_KEY, TTL_SECONDS, JSON.stringify(items)).catch(() => undefined);
        return items;
    }
    async get(id) {
        const cached = await this.redis.get(itemKey(id)).catch(() => null);
        if (cached)
            return JSON.parse(cached);
        const item = await this.products.findOne({ where: { id } });
        if (!item)
            throw new common_1.NotFoundException(`product ${id} not found`);
        await this.redis.setex(itemKey(id), TTL_SECONDS, JSON.stringify(item)).catch(() => undefined);
        return item;
    }
    async create(dto) {
        const product = await this.products.save(this.products.create(dto));
        await this.redis.del(LIST_KEY).catch(() => undefined);
        return product;
    }
};
exports.CatalogService = CatalogService;
exports.CatalogService = CatalogService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __param(1, (0, common_1.Inject)(common_2.REDIS)),
    __metadata("design:paramtypes", [typeorm_2.Repository, Function])
], CatalogService);
