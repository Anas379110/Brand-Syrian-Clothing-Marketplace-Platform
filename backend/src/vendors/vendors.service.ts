import {ConflictException, Injectable, NotFoundException} from '@nestjs/common';
import {Prisma, Role, VendorProfile, VendorStatus} from '@prisma/client';
import {PrismaService} from '../prisma/prisma.service';
import {ApplyVendorDto} from './dto';

// Slugs are URL-safe ASCII. Arabic store names romanize to nothing, so the
// fallback is a readable "store-<suffix>"; uniqueness is enforced by the DB.
function baseSlug(storeName: string): string {
  const ascii = storeName
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii.length >= 2 ? ascii.slice(0, 40) : 'store';
}

@Injectable()
export class VendorsService {
  constructor(private readonly prisma: PrismaService) {}

  /** A buyer opens a store: profile starts PENDING until an admin approves it. */
  async apply(userId: string, dto: ApplyVendorDto): Promise<VendorProfile> {
    const existing = await this.prisma.vendorProfile.findUnique({where: {userId}});
    if (existing) throw new ConflictException('store already exists for this account');
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const suffix = Math.random().toString(36).slice(2, 8);
      try {
        const profile = await this.prisma.vendorProfile.create({
          data: {userId, storeName: dto.storeName, bio: dto.bio, slug: `${baseSlug(dto.storeName)}-${suffix}`},
        });
        // Role upgrade takes effect on the next login (JWTs carry the role at issue time).
        await this.prisma.user.update({where: {id: userId}, data: {role: Role.VENDOR}});
        await this.prisma.auditLog.create({
          data: {actorId: userId, action: 'vendor.apply', entity: 'vendor_profile', entityId: profile.id},
        });
        return profile;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') continue;
        throw error;
      }
    }
    throw new ConflictException('could not allocate a store slug');
  }

  async myProfile(userId: string): Promise<VendorProfile> {
    const profile = await this.prisma.vendorProfile.findUnique({where: {userId}});
    if (!profile) throw new NotFoundException('no store for this account');
    return profile;
  }

  /** Public storefront directory: approved stores with their active product counts. */
  listPublicStores(): Promise<(VendorProfile & {_count: {products: number}})[]> {
    return this.prisma.vendorProfile.findMany({
      where: {status: VendorStatus.APPROVED},
      orderBy: {createdAt: 'asc'},
      include: {_count: {select: {products: {where: {status: 'ACTIVE'}}}}},
    });
  }

  async listByStatus(status?: VendorStatus): Promise<VendorProfile[]> {
    return this.prisma.vendorProfile.findMany({
      where: status ? {status} : {},
      orderBy: {createdAt: 'asc'},
    });
  }

  async setStatus(adminId: string, profileId: string, status: VendorStatus): Promise<VendorProfile> {
    const profile = await this.prisma.vendorProfile.findUnique({where: {id: profileId}});
    if (!profile) throw new NotFoundException('store not found');
    const updated = await this.prisma.vendorProfile.update({where: {id: profileId}, data: {status}});
    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        action: status === VendorStatus.APPROVED ? 'vendor.approve' : 'vendor.suspend',
        entity: 'vendor_profile',
        entityId: profileId,
        metaJson: {from: profile.status, to: status},
      },
    });
    return updated;
  }
}
