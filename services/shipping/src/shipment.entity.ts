import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'shipments' })
export class Shipment {
  @PrimaryColumn({ name: 'order_id' })
  orderId: string;

  @Column()
  address: string;

  @Column({ name: 'tracking_number' })
  trackingNumber: string;

  @Column({ default: 'CREATED' })
  status: string;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt: Date;
}
