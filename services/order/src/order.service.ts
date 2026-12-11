import { BadGatewayException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { env, KafkaPublisher, ordersCreated } from '@shop/common';
import { Repository } from 'typeorm';
import { ClientsService } from './clients.service';
import { CreateOrderDto } from './dto';
import { Order, OrderLine } from './order.entity';

interface ProductDto {
  id: string;
  price: number;
}

@Injectable()
export class OrderService {
  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    private readonly clients: ClientsService,
    private readonly kafka: KafkaPublisher,
  ) {}

  async create(userId: string, email: string, dto: CreateOrderDto): Promise<Order> {
    const catalogUrl = env('CATALOG_URL');
    const inventoryUrl = env('INVENTORY_URL');
    const paymentUrl = env('PAYMENT_URL');
    const shippingUrl = env('SHIPPING_URL');

    const products = await Promise.all(
      dto.items.map((item) => this.clients.get<ProductDto>(`${catalogUrl}/products/${item.productId}`)),
    );
    const lines: OrderLine[] = dto.items.map((item, index) => ({
      productId: item.productId,
      quantity: item.quantity,
      price: Number(products[index].price),
    }));
    const total = Number(lines.reduce((sum, line) => sum + line.price * line.quantity, 0).toFixed(2));

    const order = await this.orders.save(
      this.orders.create({ userId, email, items: lines, total, status: 'PENDING' }),
    );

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
      const shipment = await this.clients.post<{ trackingNumber: string }>(
        `${shippingUrl}/shipments`,
        { orderId: order.id, address: dto.address },
      );

      order.status = 'CONFIRMED';
      await this.orders.save(order);
      ordersCreated.inc();
      await this.kafka.publish(env('ORDER_TOPIC', 'order-events'), order.id, {
        type: 'order.created',
        orderId: order.id,
        userId,
        email,
        total,
        shipment: shipment.trackingNumber,
      });
      return order;
    } catch (error) {
      await this.clients
        .post(`${inventoryUrl}/inventory/release`, { orderId: order.id })
        .catch(() => undefined);
      order.status = 'FAILED';
      await this.orders.save(order);
      await this.kafka
        .publish(env('ORDER_TOPIC', 'order-events'), order.id, {
          type: 'order.failed',
          orderId: order.id,
          userId,
          email,
          reason: error instanceof Error ? error.message : String(error),
        })
        .catch(() => undefined);
      throw new BadGatewayException(
        `order failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  listByUser(userId: string) {
    return this.orders.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  async get(id: string) {
    const order = await this.orders.findOne({ where: { id } });
    if (!order) throw new NotFoundException(`order ${id} not found`);
    return order;
  }
}
