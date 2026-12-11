import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateShipmentDto {
  @IsUUID()
  orderId: string;

  @IsString()
  @IsNotEmpty()
  address: string;
}
