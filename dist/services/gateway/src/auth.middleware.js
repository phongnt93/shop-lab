"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isPublic = isPublic;
exports.createAuthMiddleware = createAuthMiddleware;
const common_1 = require("../../../libs/common/src/index.js");
const PUBLIC_ROUTES = [
    ['POST', /^\/api\/auth\/(login|register)$/],
    ['GET', /^\/api\/products(\/.*)?$/],
];
function isPublic(method, path) {
    return PUBLIC_ROUTES.some(([routeMethod, pattern]) => routeMethod === method && pattern.test(path));
}
function createAuthMiddleware(secret) {
    return function authMiddleware(req, res, next) {
        delete req.headers['x-user-id'];
        delete req.headers['x-user-email'];
        delete req.headers['x-user-role'];
        const path = req.originalUrl.split('?')[0];
        const raw = req.headers.authorization ?? '';
        const token = raw.replace(/^Bearer\s+/i, '');
        // Only /api/* is guarded; /healthz, /readyz and /metrics stay open.
        const publicRoute = !path.startsWith('/api') || isPublic(req.method, path);
        if (!token) {
            if (publicRoute)
                return next();
            res.status(401).json({ statusCode: 401, message: 'missing bearer token' });
            return;
        }
        try {
            const payload = (0, common_1.verifyToken)(token, secret);
            req.headers['x-user-id'] = payload.sub;
            req.headers['x-user-email'] = payload.email;
            req.headers['x-user-role'] = payload.role;
            next();
        }
        catch {
            res.status(401).json({ statusCode: 401, message: 'invalid or expired token' });
        }
    };
}
