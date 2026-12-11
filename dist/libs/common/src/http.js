"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.httpJson = httpJson;
async function httpJson(method, url, body, timeoutMs = 5000) {
    const response = await fetch(url, {
        method,
        headers: { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await response.text();
    if (!response.ok) {
        throw new Error(`${method} ${url} failed with ${response.status}: ${text}`);
    }
    return (text ? JSON.parse(text) : undefined);
}
