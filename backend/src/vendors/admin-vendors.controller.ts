import {Controller, Get, Param, ParseUUIDPipe, Post, Query} from '@nestjs/common';
import {Role, VendorProfile, VendorStatus} from '@prisma/client';
import {CurrentUser} from '../identity/current-user.decorator';
import type {AuthUser} from '../identity/jwt-auth.guard';
import {Roles} from '../identity/roles.decorator';
import {VendorsService} from './vendors.service';

@Roles(Role.ADMIN)
@Controller('admin/vendors')
export class AdminVendorsController {
  constructor(private readonly vendors: VendorsService) {}

  @Get()
  list(@Query('status') status?: VendorStatus): Promise<VendorProfile[]> {
    return this.vendors.listByStatus(status);
  }

  @Post(':id/approve')
  approve(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<VendorProfile> {
    return this.vendors.setStatus(admin.id, id, VendorStatus.APPROVED);
  }

  @Post(':id/suspend')
  suspend(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<VendorProfile> {
    return this.vendors.setStatus(admin.id, id, VendorStatus.SUSPENDED);
  }
}
