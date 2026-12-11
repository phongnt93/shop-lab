import { signToken } from '@shop/common';
import { createAuthMiddleware, isPublic } from './auth.middleware';

const secret = 'test-secret';

function mockRes() {
  return {
    statusCode: 200,
    body: undefined as any,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
}

function req(method: string, url: string, authorization?: string) {
  return {
    method,
    originalUrl: url,
    headers: { ...(authorization ? { authorization } : {}) } as Record<string, any>,
  } as any;
}

describe('gateway auth middleware', () => {
  const middleware = createAuthMiddleware(secret);

  it('allows public routes and non-API routes without a token', () => {
    const res = mockRes();
    const next = jest.fn();
    middleware(req('GET', '/api/products'), res as any, next);
    middleware(req('GET', '/healthz'), res as any, next);
    expect(next).toHaveBeenCalledTimes(2);
    expect(isPublic('POST', '/api/auth/login')).toBe(true);
  });

  it('rejects protected routes without a token', () => {
    const res = mockRes();
    const next = jest.fn();
    middleware(req('POST', '/api/orders'), res as any, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(401);
  });

  it('rejects invalid tokens', () => {
    const res = mockRes();
    const next = jest.fn();
    middleware(req('POST', '/api/orders', 'Bearer bad-token'), res as any, next);
    expect(res.statusCode).toBe(401);
  });

  it('injects identity headers for valid tokens and strips spoofed ones', () => {
    const token = signToken({ sub: 'u1', email: 'u1@shop.local', role: 'admin' }, secret);
    const res = mockRes();
    const next = jest.fn();
    const request = req('POST', '/api/orders', `Bearer ${token}`);
    request.headers['x-user-id'] = 'spoofed';
    middleware(request, res as any, next);
    expect(next).toHaveBeenCalled();
    expect(request.headers['x-user-id']).toBe('u1');
    expect(request.headers['x-user-role']).toBe('admin');
  });
});
