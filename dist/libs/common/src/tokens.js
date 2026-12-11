"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;
exports.signToken = signToken;
exports.verifyToken = verifyToken;
const node_crypto_1 = require("node:crypto");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
function hashPassword(password) {
    const salt = (0, node_crypto_1.randomBytes)(16).toString('hex');
    const key = (0, node_crypto_1.scryptSync)(password, salt, 64).toString('hex');
    return `${salt}:${key}`;
}
function verifyPassword(password, stored) {
    const [salt, key] = stored.split(':');
    if (!salt || !key)
        return false;
    const candidate = (0, node_crypto_1.scryptSync)(password, salt, 64);
    const expected = Buffer.from(key, 'hex');
    return candidate.length === expected.length && (0, node_crypto_1.timingSafeEqual)(candidate, expected);
}
function signToken(payload, secret, expiresIn = '1h') {
    return jsonwebtoken_1.default.sign(payload, secret, { expiresIn: expiresIn });
}
function verifyToken(token, secret) {
    return jsonwebtoken_1.default.verify(token, secret);
}
