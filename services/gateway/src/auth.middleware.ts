import type { NextFunction, Request, Response } from 'express';
import { verifyToken } from '@shop/common';

const PUBLIC_ROUTES: Array<[method: string, path: RegExp]> = [
  ['POST', /^\/api\/auth\/(login|register)$/],
  ['GET', /^\/api\/products(\/.*)?$/],
];

export function isPublic(method: string, path: string): boolean {
  return PUBLIC_ROUTES.some(([routeMethod, pattern]) => routeMethod === method && pattern.test(path));
}

export function createAuthMiddleware(secret: string) {
  return function authMiddleware(req: Request, res: Response, next: NextFunction): void {
    delete req.headers['x-user-id'];
    delete req.headers['x-user-email'];
    delete req.headers['x-user-role'];

    const path = req.originalUrl.split('?')[0];
    const raw = req.headers.authorization ?? '';
    const token = raw.replace(/^Bearer\s+/i, '');
    // Only /api/* is guarded; /healthz, /readyz and /metrics stay open.
    const publicRoute = !path.startsWith('/api') || isPublic(req.method, path);

    if (!token) {
      if (publicRoute) return next();
      res.status(401).json({ statusCode: 401, message: 'missing bearer token' });
      return;
    }

    try {
      const payload = verifyToken(token, secret);
      req.headers['x-user-id'] = payload.sub;
      req.headers['x-user-email'] = payload.email;
      req.headers['x-user-role'] = payload.role;
      next();
    } catch {
      res.status(401).json({ statusCode: 401, message: 'invalid or expired token' });
    }
  };
}
