import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReserveDto } from './dto';
import { Reservation } from './reservation.entity';
import { StockItem } from './stock.entity';

const defaultStock = () => Number(process.env.DEFAULT_STOCK ?? 100);

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(StockItem) private readonly stocks: Repository<StockItem>,
    @InjectRepository(Reservation) private readonly reservations: Repository<Reservation>,
  ) {}

  async reserve(dto: ReserveDto) {
    const existing = await this.reservations.findOne({ where: { orderId: dto.orderId } });
    if (existing) return { orderId: dto.orderId, status: existing.status, reused: true };

    for (const item of dto.items) {
      let stock = await this.stocks.findOne({ where: { productId: item.productId } });
      if (!stock) {
        stock = await this.stocks.save(
          this.stocks.create({ productId: item.productId, available: defaultStock() }),
        );
      }
      if (stock.available < item.quantity) {
        throw new ConflictException(`insufficient stock for product ${item.productId}`);
      }
    }

    for (const item of dto.items) {
      const stock = await this.stocks.findOne({ where: { productId: item.productId } });
      stock.available -= item.quantity;
      await this.stocks.save(stock);
    }

    await this.reservations.save(
      this.reservations.create({ orderId: dto.orderId, items: dto.items, status: 'RESERVED' }),
    );
    return { orderId: dto.orderId, status: 'RESERVED', reused: false };
  }

  async release(orderId: string) {
    const reservation = await this.reservations.findOne({ where: { orderId } });
    if (!reservation || reservation.status === 'RELEASED') {
      return { orderId, status: 'NOOP' };
    }
    for (const item of reservation.items) {
      const stock = await this.stocks.findOne({ where: { productId: item.productId } });
      if (!stock) continue;
      stock.available += item.quantity;
      await this.stocks.save(stock);
    }
    reservation.status = 'RELEASED';
    await this.reservations.save(reservation);
    return { orderId, status: 'RELEASED' };
  }

  async level(productId: string) {
    const stock = await this.stocks.findOne({ where: { productId } });
    return { productId, available: stock ? stock.available : defaultStock() };
  }
}
