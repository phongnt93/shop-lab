import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'stock_items' })
export class StockItem {
  @PrimaryColumn({ name: 'product_id' })
  productId: string;

  @Column({ default: 0 })
  available: number;
}
