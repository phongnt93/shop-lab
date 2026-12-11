import { Column, Entity, PrimaryColumn } from 'typeorm';

export interface ReservedItem {
  productId: string;
  quantity: number;
}

@Entity({ name: 'reservations' })
export class Reservation {
  @PrimaryColumn({ name: 'order_id' })
  orderId: string;

  @Column({ type: 'jsonb' })
  items: ReservedItem[];

  @Column({ default: 'RESERVED' })
  status: string;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt: Date;
}
