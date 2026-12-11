import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { CreateShipmentDto } from './dto';
import { Shipment } from './shipment.entity';

@Injectable()
export class ShippingService {
  constructor(@InjectRepository(Shipment) private readonly shipments: Repository<Shipment>) {}

  async create(dto: CreateShipmentDto) {
    const existing = await this.shipments.findOne({ where: { orderId: dto.orderId } });
    if (existing) return existing;
    return this.shipments.save(
      this.shipments.create({
        orderId: dto.orderId,
        address: dto.address,
        trackingNumber: `TRK-${randomUUID().slice(0, 8).toUpperCase()}`,
        status: 'CREATED',
      }),
    );
  }

  async get(orderId: string) {
    return this.shipments.findOne({ where: { orderId } });
  }
}
