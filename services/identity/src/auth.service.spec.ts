import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { hashPassword } from '@shop/common';

function repoMock() {
  const rows: any[] = [];
  return {
    rows,
    count: jest.fn(async () => rows.length),
    findOne: jest.fn(async ({ where }: any) => rows.find((r) => r.email === where.email || r.id === where.id) ?? null),
    create: jest.fn((data: any) => ({ id: data.id ?? 'id-' + rows.length, createdAt: new Date(), ...data })),
    save: jest.fn(async (row: any) => {
      if (!rows.includes(row)) rows.push(row);
      return row;
    }),
  };
}

describe('AuthService', () => {
  const secret = 'test-secret';

  beforeEach(() => {
    process.env.JWT_SECRET = secret;
  });

  it('seeds an admin when the user table is empty', async () => {
    const repo = repoMock();
    const service = new AuthService(repo as any);
    await service.onApplicationBootstrap();
    expect(repo.rows).toHaveLength(1);
    expect(repo.rows[0].role).toBe('admin');
  });

  it('registers a user and rejects duplicate emails', async () => {
    const repo = repoMock();
    const service = new AuthService(repo as any);
    const created = await service.register({ email: 'a@shop.local', password: 'Password1' });
    expect(created.role).toBe('admin'); // first user becomes admin
    await expect(
      service.register({ email: 'a@shop.local', password: 'Password1' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('logs in with valid credentials and returns a JWT', async () => {
    const repo = repoMock();
    repo.rows.push({
      id: 'u1',
      email: 'a@shop.local',
      role: 'admin',
      passwordHash: hashPassword('Password1'),
    });
    const service = new AuthService(repo as any);
    const result = await service.login({ email: 'a@shop.local', password: 'Password1' });
    expect(result.accessToken).toBeDefined();
    expect(result.role).toBe('admin');
  });

  it('rejects wrong passwords', async () => {
    const repo = repoMock();
    repo.rows.push({
      id: 'u1',
      email: 'a@shop.local',
      role: 'user',
      passwordHash: hashPassword('Password1'),
    });
    const service = new AuthService(repo as any);
    await expect(
      service.login({ email: 'a@shop.local', password: 'nope' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
