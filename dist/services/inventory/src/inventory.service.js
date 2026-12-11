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
exports.InventoryService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const reservation_entity_1 = require("./reservation.entity");
const stock_entity_1 = require("./stock.entity");
const defaultStock = () => Number(process.env.DEFAULT_STOCK ?? 100);
let InventoryService = class InventoryService {
    stocks;
    reservations;
    constructor(stocks, reservations) {
        this.stocks = stocks;
        this.reservations = reservations;
    }
    async reserve(dto) {
        const existing = await this.reservations.findOne({ where: { orderId: dto.orderId } });
        if (existing)
            return { orderId: dto.orderId, status: existing.status, reused: true };
        for (const item of dto.items) {
            let stock = await this.stocks.findOne({ where: { productId: item.productId } });
            if (!stock) {
                stock = await this.stocks.save(this.stocks.create({ productId: item.productId, available: defaultStock() }));
            }
            if (stock.available < item.quantity) {
                throw new common_1.ConflictException(`insufficient stock for product ${item.productId}`);
            }
        }
        for (const item of dto.items) {
            const stock = await this.stocks.findOne({ where: { productId: item.productId } });
            stock.available -= item.quantity;
            await this.stocks.save(stock);
        }
        await this.reservations.save(this.reservations.create({ orderId: dto.orderId, items: dto.items, status: 'RESERVED' }));
        return { orderId: dto.orderId, status: 'RESERVED', reused: false };
    }
    async release(orderId) {
        const reservation = await this.reservations.findOne({ where: { orderId } });
        if (!reservation || reservation.status === 'RELEASED') {
            return { orderId, status: 'NOOP' };
        }
        for (const item of reservation.items) {
            const stock = await this.stocks.findOne({ where: { productId: item.productId } });
            if (!stock)
                continue;
            stock.available += item.quantity;
            await this.stocks.save(stock);
        }
        reservation.status = 'RELEASED';
        await this.reservations.save(reservation);
        return { orderId, status: 'RELEASED' };
    }
    async level(productId) {
        const stock = await this.stocks.findOne({ where: { productId } });
        return { productId, available: stock ? stock.available : defaultStock() };
    }
};
exports.InventoryService = InventoryService;
exports.InventoryService = InventoryService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(stock_entity_1.StockItem)),
    __param(1, (0, typeorm_1.InjectRepository)(reservation_entity_1.Reservation)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], InventoryService);
