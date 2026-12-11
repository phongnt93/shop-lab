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
exports.OrderService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const common_2 = require("../../../libs/common/src/index.js");
const typeorm_2 = require("typeorm");
const clients_service_1 = require("./clients.service");
const order_entity_1 = require("./order.entity");
let OrderService = class OrderService {
    orders;
    clients;
    kafka;
    constructor(orders, clients, kafka) {
        this.orders = orders;
        this.clients = clients;
        this.kafka = kafka;
    }
    async create(userId, email, dto) {
        const catalogUrl = (0, common_2.env)('CATALOG_URL');
        const inventoryUrl = (0, common_2.env)('INVENTORY_URL');
        const paymentUrl = (0, common_2.env)('PAYMENT_URL');
        const shippingUrl = (0, common_2.env)('SHIPPING_URL');
        const products = await Promise.all(dto.items.map((item) => this.clients.get(`${catalogUrl}/products/${item.productId}`)));
        const lines = dto.items.map((item, index) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: Number(products[index].price),
        }));
        const total = Number(lines.reduce((sum, line) => sum + line.price * line.quantity, 0).toFixed(2));
        const order = await this.orders.save(this.orders.create({ userId, email, items: lines, total, status: 'PENDING' }));
        try {
            await this.clients.post(`${inventoryUrl}/inventory/reserve`, {
                orderId: order.id,
                items: lines.map((line) => ({ productId: line.productId, quantity: line.quantity })),
            });
            await this.clients.post(`${paymentUrl}/payments/charge`, {
                orderId: order.id,
                amount: total,
                currency: 'USD',
            });
            const shipment = await this.clients.post(`${shippingUrl}/shipments`, { orderId: order.id, address: dto.address });
            order.status = 'CONFIRMED';
            await this.orders.save(order);
            common_2.ordersCreated.inc();
            await this.kafka.publish((0, common_2.env)('ORDER_TOPIC', 'order-events'), order.id, {
                type: 'order.created',
                orderId: order.id,
                userId,
                email,
                total,
                shipment: shipment.trackingNumber,
            });
            return order;
        }
        catch (error) {
            await this.clients
                .post(`${inventoryUrl}/inventory/release`, { orderId: order.id })
                .catch(() => undefined);
            order.status = 'FAILED';
            await this.orders.save(order);
            await this.kafka
                .publish((0, common_2.env)('ORDER_TOPIC', 'order-events'), order.id, {
                type: 'order.failed',
                orderId: order.id,
                userId,
                email,
                reason: error instanceof Error ? error.message : String(error),
            })
                .catch(() => undefined);
            throw new common_1.BadGatewayException(`order failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    listByUser(userId) {
        return this.orders.find({ where: { userId }, order: { createdAt: 'DESC' } });
    }
    async get(id) {
        const order = await this.orders.findOne({ where: { id } });
        if (!order)
            throw new common_1.NotFoundException(`order ${id} not found`);
        return order;
    }
};
exports.OrderService = OrderService;
exports.OrderService = OrderService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        clients_service_1.ClientsService,
        common_2.KafkaPublisher])
], OrderService);
