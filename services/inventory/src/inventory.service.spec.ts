import { ConflictException } from '@nestjs/common';
import { InventoryService } from './inventory.service';

function setup(initial: Record<string, number> = { p1: 3 }) {
  const stocks = new Map<string, any>(
    Object.entries(initial).map(([productId, available]) => [productId, { productId, available }]),
  );
  const reservations = new Map<string, any>();
  const stockRepo = {
    findOne: jest.fn(async ({ where }: any) => stocks.get(where.productId) ?? null),
    create: jest.fn((data: any) => ({ ...data })),
    save: jest.fn(async (row: any) => {
      stocks.set(row.productId, row);
      return row;
    }),
  };
  const reservationRepo = {
    findOne: jest.fn(async ({ where }: any) => reservations.get(where.orderId) ?? null),
    create: jest.fn((data: any) => ({ createdAt: new Date(), ...data })),
    save: jest.fn(async (row: any) => {
      reservations.set(row.orderId, row);
      return row;
    }),
  };
  const service = new InventoryService(stockRepo as any, reservationRepo as any);
  return { service, stocks, stockRepo };
}

describe('InventoryService', () => {
  it('reserves stock and is idempotent per orderId', async () => {
    const { service, stocks } = setup({ p1: 3 });
    const dto = { orderId: 'o1', items: [{ productId: 'p1', quantity: 2 }] };

    await expect(service.reserve(dto)).resolves.toMatchObject({ status: 'RESERVED' });
    expect(stocks.get('p1').available).toBe(1);
    await expect(service.reserve(dto)).resolves.toMatchObject({ reused: true });
    expect(stocks.get('p1').available).toBe(1);
  });

  it('rejects when stock is insufficient', async () => {
    const { service } = setup({ p1: 1 });
    await expect(
      service.reserve({ orderId: 'o2', items: [{ productId: 'p1', quantity: 2 }] }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('releases previously reserved stock', async () => {
    const { service, stocks } = setup({ p1: 3 });
    await service.reserve({ orderId: 'o3', items: [{ productId: 'p1', quantity: 2 }] });
    await service.release('o3');
    expect(stocks.get('p1').available).toBe(3);
    await expect(service.release('o3')).resolves.toEqual({ orderId: 'o3', status: 'NOOP' });
  });

  it('creates stock with the default level for unknown products', async () => {
    const { service } = setup({});
    await expect(service.level('new-product')).resolves.toEqual({
      productId: 'new-product',
      available: 100,
    });
  });
});
