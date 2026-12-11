import { buildEmailJob, parseOrderEvent } from './jobs';

describe('notification worker message mapping', () => {
  it('maps order.created events to an email job', () => {
    const event = parseOrderEvent(
      JSON.stringify({
        type: 'order.created',
        orderId: 'o1',
        email: 'buyer@shop.local',
        total: 100,
        shipment: 'TRK-ABC',
      }),
    );
    expect(event).not.toBeNull();
    expect(buildEmailJob(event!)).toEqual({
      to: 'buyer@shop.local',
      subject: 'Order o1 confirmed',
      body: { orderId: 'o1', total: 100, shipment: 'TRK-ABC' },
    });
  });

  it('ignores failed orders and malformed messages', () => {
    expect(buildEmailJob({ type: 'order.failed', orderId: 'o1' })).toBeNull();
    expect(parseOrderEvent('not-json')).toBeNull();
    expect(parseOrderEvent(JSON.stringify({ type: 'order.created' }))).toBeNull();
  });
});
