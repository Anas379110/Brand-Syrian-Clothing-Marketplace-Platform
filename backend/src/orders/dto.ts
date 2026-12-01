import {Type} from 'class-transformer';
import {ArrayMinSize, IsArray, IsEnum, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength, ValidateNested} from 'class-validator';
import {PaymentMethod} from '@prisma/client';

export class OrderItemDto {
  @IsUUID()
  productId!: string;

  @IsInt()
  @Min(1)
  @Max(100)
  quantity!: number;
}

export class AddressDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  fullName!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  city!: string;

  @IsString()
  @MinLength(4)
  @MaxLength(200)
  street!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(24)
  phone!: string;
}

export class PlaceOrderDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({each: true})
  @Type(() => OrderItemDto)
  items!: OrderItemDto[];

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @ValidateNested()
  @Type(() => AddressDto)
  address!: AddressDto;
}

export class ResolveDisputeDto {
  @IsIn(['refund', 'release'])
  action!: 'refund' | 'release';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
