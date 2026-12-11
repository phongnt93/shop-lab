import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { REDIS } from '@shop/common';
import type Redis from 'ioredis';
import { Repository } from 'typeorm';
import { CreateProductDto } from './dto';
import { Product } from './product.entity';

const LIST_KEY = 'catalog:list';
const itemKey = (id: string) => `catalog:item:${id}`;
const TTL_SECONDS = 60;

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  async list(): Promise<Product[]> {
    const cached = await this.redis.get(LIST_KEY).catch(() => null);
    if (cached) return JSON.parse(cached) as Product[];
    const items = await this.products.find({ order: { createdAt: 'DESC' } });
    await this.redis.setex(LIST_KEY, TTL_SECONDS, JSON.stringify(items)).catch(() => undefined);
    return items;
  }

  async get(id: string): Promise<Product> {
    const cached = await this.redis.get(itemKey(id)).catch(() => null);
    if (cached) return JSON.parse(cached) as Product;
    const item = await this.products.findOne({ where: { id } });
    if (!item) throw new NotFoundException(`product ${id} not found`);
    await this.redis.setex(itemKey(id), TTL_SECONDS, JSON.stringify(item)).catch(() => undefined);
    return item;
  }

  async create(dto: CreateProductDto): Promise<Product> {
    const product = await this.products.save(this.products.create(dto));
    await this.redis.del(LIST_KEY).catch(() => undefined);
    return product;
  }
}
