import {Body, Controller, Get, Post} from '@nestjs/common';
import {Role, VendorProfile} from '@prisma/client';
import {CurrentUser} from '../identity/current-user.decorator';
import {Public} from '../identity/public.decorator';
import type {AuthUser} from '../identity/jwt-auth.guard';
import {Roles} from '../identity/roles.decorator';
import {ApplyVendorDto} from './dto';
import {VendorsService} from './vendors.service';

@Controller('vendors')
export class VendorsController {
  constructor(private readonly vendors: VendorsService) {}

  @Public()
  @Get()
  stores(): Promise<(VendorProfile & {_count: {products: number}})[]> {
    return this.vendors.listPublicStores();
  }

  @Post('apply')
  apply(@CurrentUser() user: AuthUser, @Body() dto: ApplyVendorDto): Promise<VendorProfile> {
    return this.vendors.apply(user.id, dto);
  }

  @Roles(Role.VENDOR, Role.ADMIN)
  @Get('me')
  me(@CurrentUser() user: AuthUser): Promise<VendorProfile> {
    return this.vendors.myProfile(user.id);
  }
}
