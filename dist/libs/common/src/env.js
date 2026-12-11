"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = env;
exports.envNumber = envNumber;
function env(name, fallback) {
    const value = process.env[name] ?? fallback;
    if (value === undefined) {
        throw new Error(`Missing required env var: ${name}`);
    }
    return value;
}
function envNumber(name, fallback) {
    const raw = process.env[name];
    return raw === undefined ? fallback : Number(raw);
}
