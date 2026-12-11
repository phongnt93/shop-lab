"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisProvider = exports.REDIS = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
exports.REDIS = Symbol('REDIS');
exports.redisProvider = {
    provide: exports.REDIS,
    useFactory: () => new ioredis_1.default(process.env.REDIS_URL ?? 'redis://localhost:6379', {
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
    }),
};
