"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
const common_1 = require("@nestjs/common");
const common_2 = require("../../../libs/common/src/index.js");
const amqp = __importStar(require("amqplib"));
const kafkajs_1 = require("kafkajs");
const jobs_1 = require("./jobs");
const QUEUE = 'email.jobs';
let NotificationService = class NotificationService {
    consumer = new kafkajs_1.Kafka({
        clientId: 'notification-worker',
        brokers: (0, common_2.kafkaBrokers)(),
        retry: { retries: 10 },
    }).consumer({ groupId: 'notification-worker' });
    connection = null;
    channel = null;
    async onModuleInit() {
        await this.consumer.connect();
        await this.consumer.subscribe({
            topic: (0, common_2.env)('ORDER_TOPIC', 'order-events'),
            fromBeginning: true,
        });
        await this.consumer.run({
            eachMessage: async ({ message }) => {
                const raw = message.value?.toString() ?? '';
                await this.handleMessage(raw);
            },
        });
        console.log(JSON.stringify({ event: 'kafka-consumer-started', topic: (0, common_2.env)('ORDER_TOPIC', 'order-events') }));
    }
    async handleMessage(raw) {
        const event = (0, jobs_1.parseOrderEvent)(raw);
        if (!event)
            return;
        const job = (0, jobs_1.buildEmailJob)(event);
        if (!job)
            return;
        const channel = await this.getChannel();
        channel.sendToQueue(QUEUE, Buffer.from(JSON.stringify(job)), { persistent: true });
    }
    async getChannel() {
        if (this.channel)
            return this.channel;
        this.connection = await amqp.connect((0, common_2.env)('RABBITMQ_URL', 'amqp://shop:shop@localhost:5672'));
        this.connection.on('close', () => {
            this.channel = null;
            this.connection = null;
        });
        this.channel = await this.connection.createChannel();
        await this.channel.assertQueue(QUEUE, { durable: true });
        return this.channel;
    }
    async onModuleDestroy() {
        await this.consumer.disconnect().catch(() => undefined);
        await this.connection?.close().catch(() => undefined);
    }
};
exports.NotificationService = NotificationService;
exports.NotificationService = NotificationService = __decorate([
    (0, common_1.Injectable)()
], NotificationService);
