import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Kafka, Producer } from 'kafkajs';

export function kafkaBrokers(): string[] {
  return envList(process.env.KAFKA_BROKERS ?? 'localhost:9092');
}

function envList(value: string): string[] {
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

@Injectable()
export class KafkaPublisher implements OnModuleInit, OnModuleDestroy {
  private readonly kafka = new Kafka({
    clientId: process.env.KAFKA_CLIENT_ID ?? 'shop-service',
    brokers: kafkaBrokers(),
    retry: { retries: 5 },
  });

  private readonly producer: Producer = this.kafka.producer();

  async onModuleInit(): Promise<void> {
    await this.producer.connect();
  }

  async publish(topic: string, key: string, payload: unknown): Promise<void> {
    await this.producer.send({
      topic,
      messages: [{ key, value: JSON.stringify(payload) }],
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.producer.disconnect();
  }
}
