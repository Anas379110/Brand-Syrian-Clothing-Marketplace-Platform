import {IsOptional, IsString, MaxLength, MinLength} from 'class-validator';

export class ApplyVendorDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  storeName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;
}
