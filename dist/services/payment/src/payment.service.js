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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const node_crypto_1 = require("node:crypto");
const stripe_1 = __importDefault(require("stripe"));
const typeorm_2 = require("typeorm");
const payment_entity_1 = require("./payment.entity");
let PaymentService = class PaymentService {
    payments;
    stripe;
    constructor(payments) {
        this.payments = payments;
        const key = process.env.STRIPE_SECRET_KEY;
        const mock = process.env.MOCK_STRIPE !== 'false';
        this.stripe = key && !mock ? new stripe_1.default(key) : null;
    }
    async charge(dto) {
        const existing = await this.payments.findOne({ where: { orderId: dto.orderId } });
        if (existing)
            return existing;
        let providerRef = `pi_mock_${(0, node_crypto_1.randomUUID)()}`;
        if (this.stripe) {
            const intent = await this.stripe.paymentIntents.create({
                amount: Math.round(dto.amount * 100),
                currency: (dto.currency ?? 'USD').toLowerCase(),
                payment_method: 'pm_card_visa',
                confirm: true,
                automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
            });
            providerRef = intent.id;
        }
        return this.payments.save(this.payments.create({
            orderId: dto.orderId,
            amount: dto.amount,
            currency: dto.currency ?? 'USD',
            providerRef,
            status: 'SUCCEEDED',
        }));
    }
    async get(orderId) {
        return this.payments.findOne({ where: { orderId } });
    }
};
exports.PaymentService = PaymentService;
exports.PaymentService = PaymentService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(payment_entity_1.Payment)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], PaymentService);
