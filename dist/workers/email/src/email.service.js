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
exports.EmailService = void 0;
const common_1 = require("@nestjs/common");
const common_2 = require("../../../libs/common/src/index.js");
const amqp = __importStar(require("amqplib"));
const mail_1 = require("./mail");
const QUEUE = 'email.jobs';
let EmailService = class EmailService {
    connection = null;
    channel = null;
    async onModuleInit() {
        this.connection = await amqp.connect((0, common_2.env)('RABBITMQ_URL', 'amqp://shop:shop@localhost:5672'));
        this.channel = await this.connection.createChannel();
        await this.channel.assertQueue(QUEUE, { durable: true });
        await this.channel.consume(QUEUE, (message) => {
            if (!message)
                return;
            try {
                const job = JSON.parse(message.content.toString());
                // A real SMTP integration would be plugged in here; for the lab we
                // emit a structured log line that Filebeat ships to Elasticsearch.
                console.log(JSON.stringify((0, mail_1.formatEmail)(job)));
                this.channel?.ack(message);
            }
            catch (error) {
                console.log(JSON.stringify({ event: 'EMAIL_FAILED', error: String(error) }));
                this.channel?.nack(message, false, false);
            }
        });
        console.log(JSON.stringify({ event: 'rabbitmq-consumer-started', queue: QUEUE }));
    }
    async onModuleDestroy() {
        await this.channel?.close().catch(() => undefined);
        await this.connection?.close().catch(() => undefined);
    }
};
exports.EmailService = EmailService;
exports.EmailService = EmailService = __decorate([
    (0, common_1.Injectable)()
], EmailService);
