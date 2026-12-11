import { CatalogService } from './catalog.service';

function mocks() {
  const rows: any[] = [];
  const repo = {
    rows,
    find: jest.fn(async () => [...rows]),
    findOne: jest.fn(async ({ where }: any) => rows.find((r) => r.id === where.id) ?? null),
    create: jest.fn((data: any) => ({ id: data.id ?? 'p-' + rows.length, createdAt: new Date(), ...data })),
    save: jest.fn(async (row: any) => {
      rows.push(row);
      return row;
    }),
  };
  const store = new Map<string, string>();
  const redis = {
    get: jest.fn(async (key: string) => store.get(key) ?? null),
    setex: jest.fn(async (key: string, _ttl: number, value: string) => {
      store.set(key, value);
    }),
    del: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
  return { repo, redis };
}

describe('CatalogService caching', () => {
  it('caches the product list and invalidates it on create', async () => {
    const { repo, redis } = mocks();
    const service = new CatalogService(repo as any, redis as any);

    await service.create({ name: 'Mechanical Keyboard', price: 89.5 });
    await service.list();
    await service.list();
    expect(repo.find).toHaveBeenCalledTimes(1); // second call served from cache

    await service.create({ name: 'USB-C Hub', price: 39 });
    expect(redis.del).toHaveBeenCalledWith('catalog:list');
  });

  it('throws NotFound for unknown products', async () => {
    const { repo, redis } = mocks();
    const service = new CatalogService(repo as any, redis as any);
    await expect(service.get('missing')).rejects.toThrow(/not found/);
  });
});
