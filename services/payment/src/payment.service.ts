import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import Stripe from 'stripe';
import { Repository } from 'typeorm';
import { ChargeDto } from './dto';
import { Payment } from './payment.entity';

@Injectable()
export class PaymentService {
  private readonly stripe: Stripe | null;

  constructor(@InjectRepository(Payment) private readonly payments: Repository<Payment>) {
    const key = process.env.STRIPE_SECRET_KEY;
    const mock = process.env.MOCK_STRIPE !== 'false';
    this.stripe = key && !mock ? new Stripe(key) : null;
  }

  async charge(dto: ChargeDto) {
    const existing = await this.payments.findOne({ where: { orderId: dto.orderId } });
    if (existing) return existing;

    let providerRef = `pi_mock_${randomUUID()}`;
    if (this.stripe) {
      const intent = await this.stripe.paymentIntents.create({
        amount: Math.round(dto.amount * 100),
        currency: (dto.currency ?? 'USD').toLowerCase(),
        payment_method: 'pm_card_visa',
        confirm: true,
        automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
      });
      providerRef = intent.id;
    }

    return this.payments.save(
      this.payments.create({
        orderId: dto.orderId,
        amount: dto.amount,
        currency: dto.currency ?? 'USD',
        providerRef,
        status: 'SUCCEEDED',
      }),
    );
  }

  async get(orderId: string) {
    return this.payments.findOne({ where: { orderId } });
  }
}
