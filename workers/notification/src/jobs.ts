export interface OrderEvent {
  type?: string;
  orderId: string;
  userId?: string;
  email?: string;
  total?: number;
  shipment?: string;
  reason?: string;
}

export interface EmailJob {
  to: string;
  subject: string;
  body: Record<string, unknown>;
}

export function parseOrderEvent(raw: string): OrderEvent | null {
  try {
    const event = JSON.parse(raw);
    if (!event || typeof event.orderId !== 'string') return null;
    return event as OrderEvent;
  } catch {
    return null;
  }
}

export function buildEmailJob(event: OrderEvent): EmailJob | null {
  if (event.type !== 'order.created') return null;
  return {
    to: event.email ?? 'unknown@shop.local',
    subject: `Order ${event.orderId} confirmed`,
    body: { orderId: event.orderId, total: event.total, shipment: event.shipment },
  };
}
