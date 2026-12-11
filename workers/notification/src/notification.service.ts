import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { env, kafkaBrokers } from '@shop/common';
import * as amqp from 'amqplib';
import { Kafka } from 'kafkajs';
import { buildEmailJob, parseOrderEvent } from './jobs';

const QUEUE = 'email.jobs';

@Injectable()
export class NotificationService implements OnModuleInit, OnModuleDestroy {
  private readonly consumer = new Kafka({
    clientId: 'notification-worker',
    brokers: kafkaBrokers(),
    retry: { retries: 10 },
  }).consumer({ groupId: 'notification-worker' });

  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;

  async onModuleInit(): Promise<void> {
    await this.consumer.connect();
    await this.consumer.subscribe({
      topic: env('ORDER_TOPIC', 'order-events'),
      fromBeginning: true,
    });
    await this.consumer.run({
      eachMessage: async ({ message }) => {
        const raw = message.value?.toString() ?? '';
        await this.handleMessage(raw);
      },
    });
    console.log(JSON.stringify({ event: 'kafka-consumer-started', topic: env('ORDER_TOPIC', 'order-events') }));
  }

  async handleMessage(raw: string): Promise<void> {
    const event = parseOrderEvent(raw);
    if (!event) return;
    const job = buildEmailJob(event);
    if (!job) return;
    const channel = await this.getChannel();
    channel.sendToQueue(QUEUE, Buffer.from(JSON.stringify(job)), { persistent: true });
  }

  private async getChannel(): Promise<amqp.Channel> {
    if (this.channel) return this.channel;
    this.connection = await amqp.connect(env('RABBITMQ_URL', 'amqp://shop:shop@localhost:5672'));
    this.connection.on('close', () => {
      this.channel = null;
      this.connection = null;
    });
    this.channel = await this.connection.createChannel();
    await this.channel.assertQueue(QUEUE, { durable: true });
    return this.channel;
  }

  async onModuleDestroy(): Promise<void> {
    await this.consumer.disconnect().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
  }
}
