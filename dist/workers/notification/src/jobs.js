"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseOrderEvent = parseOrderEvent;
exports.buildEmailJob = buildEmailJob;
function parseOrderEvent(raw) {
    try {
        const event = JSON.parse(raw);
        if (!event || typeof event.orderId !== 'string')
            return null;
        return event;
    }
    catch {
        return null;
    }
}
function buildEmailJob(event) {
    if (event.type !== 'order.created')
        return null;
    return {
        to: event.email ?? 'unknown@shop.local',
        subject: `Order ${event.orderId} confirmed`,
        body: { orderId: event.orderId, total: event.total, shipment: event.shipment },
    };
}
