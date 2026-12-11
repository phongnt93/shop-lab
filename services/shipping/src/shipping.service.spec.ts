import { ShippingService } from './shipping.service';

describe('ShippingService', () => {
  const rows: any[] = [];
  const repo = {
    rows,
    findOne: jest.fn(async ({ where }: any) => rows.find((r) => r.orderId === where.orderId) ?? null),
    create: jest.fn((data: any) => ({ createdAt: new Date(), ...data })),
    save: jest.fn(async (row: any) => {
      rows.push(row);
      return row;
    }),
  };
  const service = new ShippingService(repo as any);

  it('creates a shipment with a tracking number', async () => {
    const shipment = await service.create({ orderId: 'o1', address: 'Hanoi' });
    expect(shipment.trackingNumber).toMatch(/^TRK-/);
    expect(shipment.status).toBe('CREATED');
  });

  it('returns the same shipment for a repeated orderId', async () => {
    const again = await service.create({ orderId: 'o1', address: 'Hanoi' });
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(again.trackingNumber).toBe(rows[0].trackingNumber);
  });
});
