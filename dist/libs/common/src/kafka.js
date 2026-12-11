"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.KafkaPublisher = void 0;
exports.kafkaBrokers = kafkaBrokers;
const common_1 = require("@nestjs/common");
const kafkajs_1 = require("kafkajs");
function kafkaBrokers() {
    return envList(process.env.KAFKA_BROKERS ?? 'localhost:9092');
}
function envList(value) {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
}
let KafkaPublisher = class KafkaPublisher {
    kafka = new kafkajs_1.Kafka({
        clientId: process.env.KAFKA_CLIENT_ID ?? 'shop-service',
        brokers: kafkaBrokers(),
        retry: { retries: 5 },
    });
    producer = this.kafka.producer();
    async onModuleInit() {
        await this.producer.connect();
    }
    async publish(topic, key, payload) {
        await this.producer.send({
            topic,
            messages: [{ key, value: JSON.stringify(payload) }],
        });
    }
    async onModuleDestroy() {
        await this.producer.disconnect();
    }
};
exports.KafkaPublisher = KafkaPublisher;
exports.KafkaPublisher = KafkaPublisher = __decorate([
    (0, common_1.Injectable)()
], KafkaPublisher);
