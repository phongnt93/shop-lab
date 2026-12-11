"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatEmail = formatEmail;
function formatEmail(job) {
    return {
        event: 'EMAIL_SENT',
        to: job.to,
        subject: job.subject,
        orderId: job.body?.orderId,
    };
}
