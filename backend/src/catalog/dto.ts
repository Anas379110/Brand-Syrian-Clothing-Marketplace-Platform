import {Type} from 'class-transformer';
import {IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength} from 'class-validator';

export class CreateCategoryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  slug!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  nameAr!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  nameEn!: string;

  @IsOptional()
  @IsUUID()
  parentId?: string;
}

export class CreateProductDto {
  @IsUUID()
  categoryId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  titleAr!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  titleEn!: string;

  @IsString()
  @MaxLength(2000)
  descAr!: string;

  @IsString()
  @MaxLength(2000)
  descEn!: string;

  // Integer minor units; SYP has no minor unit in practice but the model stays currency-agnostic.
  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  priceCents!: number;

  @IsInt()
  @Min(0)
  @Max(1_000_000)
  stock!: number;
}

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  titleAr?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  titleEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descAr?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descEn?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  priceCents?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  stock?: number;
}

export class ListProductsQuery {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  q?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  vendor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number;
}
