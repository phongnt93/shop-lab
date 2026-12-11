import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'payments' })
export class Payment {
  @PrimaryColumn({ name: 'order_id' })
  orderId: string;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: { to: (value: number) => value, from: (value: string) => Number(value) },
  })
  amount: number;

  @Column({ default: 'USD' })
  currency: string;

  @Column({ name: 'provider_ref' })
  providerRef: string;

  @Column({ default: 'SUCCEEDED' })
  status: string;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt: Date;
}
