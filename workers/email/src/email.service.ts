import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { env } from '@shop/common';
import * as amqp from 'amqplib';
import { EmailJob, formatEmail } from './mail';

const QUEUE = 'email.jobs';

@Injectable()
export class EmailService implements OnModuleInit, OnModuleDestroy {
  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;

  async onModuleInit(): Promise<void> {
    this.connection = await amqp.connect(env('RABBITMQ_URL', 'amqp://shop:shop@localhost:5672'));
    this.channel = await this.connection.createChannel();
    await this.channel.assertQueue(QUEUE, { durable: true });
    await this.channel.consume(QUEUE, (message) => {
      if (!message) return;
      try {
        const job = JSON.parse(message.content.toString()) as EmailJob;
        // A real SMTP integration would be plugged in here; for the lab we
        // emit a structured log line that Filebeat ships to Elasticsearch.
        console.log(JSON.stringify(formatEmail(job)));
        this.channel?.ack(message);
      } catch (error) {
        console.log(JSON.stringify({ event: 'EMAIL_FAILED', error: String(error) }));
        this.channel?.nack(message, false, false);
      }
    });
    console.log(JSON.stringify({ event: 'rabbitmq-consumer-started', queue: QUEUE }));
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
  }
}
