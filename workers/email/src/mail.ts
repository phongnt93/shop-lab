export interface EmailJob {
  to: string;
  subject: string;
  body?: { orderId?: string } & Record<string, unknown>;
}

export function formatEmail(job: EmailJob) {
  return {
    event: 'EMAIL_SENT',
    to: job.to,
    subject: job.subject,
    orderId: job.body?.orderId,
  };
}
