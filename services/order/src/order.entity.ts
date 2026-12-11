import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export interface OrderLine {
  productId: string;
  quantity: number;
  price: number;
}

@Entity({ name: 'orders' })
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ default: 'unknown@shop.local' })
  email: string;

  @Column({ type: 'jsonb' })
  items: OrderLine[];

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: { to: (value: number) => value, from: (value: string) => Number(value) },
  })
  total: number;

  @Column({ default: 'PENDING' })
  status: string;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt: Date;
}
