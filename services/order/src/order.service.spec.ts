import { OrderService } from './order.service';

function setup(overrides: any = {}) {
  const rows: any[] = [];
  const repo = {
    rows,
    create: jest.fn((data: any) => ({ id: 'order-1', createdAt: new Date(), ...data })),
    save: jest.fn(async (row: any) => {
      const index = rows.findIndex((r) => r.id === row.id);
      if (index >= 0) rows[index] = row;
      else rows.push(row);
      return row;
    }),
    findOne: jest.fn(async ({ where }: any) => rows.find((r) => r.id === where.id) ?? null),
    find: jest.fn(async () => rows),
  };
  const clients = {
    get: jest.fn(async () => ({ id: 'p1', price: 50 })),
    post: jest.fn(async () => ({ trackingNumber: 'TRK-1' })),
    ...overrides.clients,
  };
  const kafka = { publish: jest.fn(async () => undefined), ...overrides.kafka };
  process.env.CATALOG_URL = 'http://catalog';
  process.env.INVENTORY_URL = 'http://inventory';
  process.env.PAYMENT_URL = 'http://payment';
  process.env.SHIPPING_URL = 'http://shipping';
  const service = new OrderService(repo as any, clients as any, kafka as any);
  return { service, repo, clients, kafka };
}

describe('OrderService orchestration', () => {
  it('confirms an order and publishes order.created', async () => {
    const { service, repo, clients, kafka } = setup();
    const order = await service.create('u1', 'u1@shop.local', {
      items: [{ productId: 'p1', quantity: 2 }],
      address: 'Hanoi',
    });

    expect(order.status).toBe('CONFIRMED');
    expect(order.total).toBe(100);
    expect(clients.post).toHaveBeenCalledWith(
      'http://inventory/inventory/reserve',
      expect.objectContaining({ orderId: 'order-1' }),
    );
    expect(clients.post).toHaveBeenCalledWith(
      'http://payment/payments/charge',
      expect.objectContaining({ amount: 100 }),
    );
    expect(kafka.publish).toHaveBeenCalledWith(
      'order-events',
      'order-1',
      expect.objectContaining({ type: 'order.created' }),
    );
    expect(repo.rows[0].status).toBe('CONFIRMED');
  });

  it('compensates inventory and marks the order FAILED when payment fails', async () => {
    const { service, repo, clients, kafka } = setup({
      clients: {
        get: jest.fn(async () => ({ id: 'p1', price: 50 })),
        post: jest.fn(async (url: string) => {
          if (url.includes('/payments/')) throw new Error('card declined');
          return {};
        }),
      },
    });

    await expect(
      service.create('u1', 'u1@shop.local', {
        items: [{ productId: 'p1', quantity: 1 }],
        address: 'Hanoi',
      }),
    ).rejects.toThrow(/order failed/);

    expect(clients.post).toHaveBeenCalledWith(
      'http://inventory/inventory/release',
      expect.objectContaining({ orderId: 'order-1' }),
    );
    expect(repo.rows[0].status).toBe('FAILED');
    expect(kafka.publish).toHaveBeenCalledWith(
      'order-events',
      'order-1',
      expect.objectContaining({ type: 'order.failed' }),
    );
  });
});
