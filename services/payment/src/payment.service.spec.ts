import { PaymentService } from './payment.service';

function setup() {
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
  return { service: new PaymentService(repo as any), repo };
}

describe('PaymentService (mock Stripe)', () => {
  beforeEach(() => {
    process.env.MOCK_STRIPE = 'true';
    process.env.STRIPE_SECRET_KEY = 'sk_test_dummy';
  });

  it('creates a succeeded mock payment', async () => {
    const { service } = setup();
    const payment = await service.charge({ orderId: 'o1', amount: 99.5, currency: 'USD' });
    expect(payment.status).toBe('SUCCEEDED');
    expect(payment.providerRef).toMatch(/^pi_mock_/);
  });

  it('is idempotent per orderId', async () => {
    const { service, repo } = setup();
    const first = await service.charge({ orderId: 'o1', amount: 99.5 });
    const second = await service.charge({ orderId: 'o1', amount: 99.5 });
    expect(second.providerRef).toBe(first.providerRef);
    expect(repo.save).toHaveBeenCalledTimes(1);
  });
});
