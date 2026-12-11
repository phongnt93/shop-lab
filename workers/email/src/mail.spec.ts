import { formatEmail } from './mail';

describe('email worker formatting', () => {
  it('builds a structured log line', () => {
    expect(
      formatEmail({ to: 'a@shop.local', subject: 'Order o1 confirmed', body: { orderId: 'o1' } }),
    ).toEqual({
      event: 'EMAIL_SENT',
      to: 'a@shop.local',
      subject: 'Order o1 confirmed',
      orderId: 'o1',
    });
  });
});
