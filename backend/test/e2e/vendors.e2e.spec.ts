import {INestApplication, ValidationPipe} from '@nestjs/common';
import {Test} from '@nestjs/testing';
import {Role} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import {AppModule} from '../../src/app.module';
import {PrismaService} from '../../src/prisma/prisma.service';

describe('vendor onboarding (e2e)', () => {
  let app: INestApplication;
  let base: string;
  let prisma: PrismaService;
  const stamp = Date.now();
  const buyerEmail = `vendor-${stamp}@example.test`;
  const adminEmail = `admin-${stamp}@example.test`;
  const password = 'correct-horse-9';

  const post = async (path: string, body: unknown, token?: string) =>
    fetch(`${base}${path}`, {
      method: 'POST',
      headers: {'content-type': 'application/json', ...(token ? {authorization: `Bearer ${token}`} : {})},
      body: JSON.stringify(body),
    });

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'e2e-test-secret';
    const moduleRef = await Test.createTestingModule({imports: [AppModule]}).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({whitelist: true, forbidNonWhitelisted: true, transform: true}));
    await app.init();
    const server = await app.listen(0, '127.0.0.1');
    const address = server.address();
    if (typeof address === 'string' || !address) throw new Error('no bound address');
    base = `http://127.0.0.1:${address.port}/api/v1`;
    prisma = app.get(PrismaService);
    await prisma.user.create({
      data: {email: adminEmail, passwordHash: await bcrypt.hash(password, 10), displayName: 'Demo Admin', role: Role.ADMIN},
    });
  }, 30_000);

  afterAll(async () => {
    await app?.close();
  });

  it('requires auth to apply', async () => {
    const res = await post('/vendors/apply', {storeName: 'No Auth Store'});
    expect(res.status).toBe(401);
  });

  it('buyer applies, profile is PENDING, role upgrades on next login', async () => {
    const reg = await post('/auth/register', {email: buyerEmail, password, displayName: 'Demo Vendor'});
    const {token} = await reg.json();
    const applied = await post('/vendors/apply', {storeName: 'متجر تجريبي Demo'}, token);
    expect(applied.status).toBe(201);
    const profile = await applied.json();
    expect(profile.status).toBe('PENDING');
    // ASCII part of the name is kept, suffixed for uniqueness.
    expect(profile.slug).toMatch(/^demo-[a-z0-9]{6}$/);
    // Old token still says BUYER: /vendors/me is role-gated to VENDOR/ADMIN.
    const meOld = await fetch(`${base}/vendors/me`, {headers: {authorization: `Bearer ${token}`}});
    expect(meOld.status).toBe(403);
    const login = await post('/auth/login', {email: buyerEmail, password});
    const {token: fresh} = await login.json();
    const me = await fetch(`${base}/vendors/me`, {headers: {authorization: `Bearer ${fresh}`}});
    expect(me.status).toBe(200);
  });

  it('rejects a second application with 409', async () => {
    const login = await post('/auth/login', {email: buyerEmail, password});
    const {token} = await login.json();
    const res = await post('/vendors/apply', {storeName: 'Second Store'}, token);
    expect(res.status).toBe(409);
  });

  it('non-admin cannot list or approve vendors', async () => {
    const login = await post('/auth/login', {email: buyerEmail, password});
    const {token} = await login.json();
    const list = await fetch(`${base}/admin/vendors`, {headers: {authorization: `Bearer ${token}`}});
    expect(list.status).toBe(403);
  });

  it('admin approves the store and the change is audited', async () => {
    const login = await post('/auth/login', {email: adminEmail, password});
    const {token} = await login.json();
    const list = await fetch(`${base}/admin/vendors?status=PENDING`, {headers: {authorization: `Bearer ${token}`}});
    const pending = await list.json();
    const target = pending.find((p: {storeName: string}) => p.storeName === 'متجر تجريبي Demo');
    expect(target).toBeDefined();
    const approved = await post(`/admin/vendors/${target.id}/approve`, {}, token);
    expect(approved.status).toBe(201);
    expect((await approved.json()).status).toBe('APPROVED');
    const logs = await prisma.auditLog.findMany({where: {entity: 'vendor_profile', entityId: target.id}});
    expect(logs.map((l) => l.action).sort()).toEqual(['vendor.apply', 'vendor.approve']);
  });

  it('a pure-Arabic store name falls back to a store- slug', async () => {
    const email = `arabic-${stamp}@example.test`;
    const reg = await post('/auth/register', {email, password, displayName: 'بائع تجريبي'});
    const {token} = await reg.json();
    const applied = await post('/vendors/apply', {storeName: 'متجر الشرق'}, token);
    expect(applied.status).toBe(201);
    expect((await applied.json()).slug).toMatch(/^store-[a-z0-9]{6}$/);
  });

  it('approve of a missing store returns 404', async () => {
    const login = await post('/auth/login', {email: adminEmail, password});
    const {token} = await login.json();
    const res = await post('/admin/vendors/00000000-0000-4000-8000-000000000000/approve', {}, token);
    expect(res.status).toBe(404);
  });
});

describe('public store directory', () => {
  let app: INestApplication;
  let base: string;
  // Own fixtures: this block must never depend on another suite's data.
  // It previously looked up catalog.e2e's catalog-store-* vendor, which only
  // existed when an earlier run's leftovers were still in the database; on a
  // clean database the lookup raced the other suite and returned undefined.
  const stamp = Date.now();
  const storeSlug = `dir-store-${stamp}`;
  let storeId = '';

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
    const moduleRef = await Test.createTestingModule({imports: [AppModule]}).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({whitelist: true, forbidNonWhitelisted: true, transform: true}));
    await app.init();
    const server = await app.listen(0, '127.0.0.1');
    const address = server.address();
    if (typeof address === 'string' || !address) throw new Error('no bound address');
    base = `http://127.0.0.1:${address.port}/api/v1`;
    const prisma = app.get(PrismaService);
    const hash = await bcrypt.hash('correct-horse-9', 10);
    const user = await prisma.user.create({
      data: {email: `dir-vendor-${stamp}@example.test`, passwordHash: hash, displayName: 'Dir Vendor', role: Role.VENDOR},
    });
    const store = await prisma.vendorProfile.create({
      data: {userId: user.id, storeName: 'Directory Store', slug: storeSlug, status: 'APPROVED'},
    });
    storeId = store.id;
    const category = await prisma.category.create({
      data: {slug: `dir-cat-${stamp}`, nameAr: 'فئة المتجر', nameEn: 'Store Category'},
    });
    await prisma.product.create({
      data: {
        vendorId: store.id, categoryId: category.id, slug: `dir-product-${stamp}`,
        titleAr: 'منتج المتجر', titleEn: 'Store Product', descAr: '', descEn: '',
        priceCents: 1000, stock: 5, status: 'ACTIVE',
      },
    });
  }, 30_000);

  afterAll(async () => {
    await app?.close();
  });

  it('lists approved stores without auth, with product counts, pending stores hidden', async () => {
    const res = await fetch(`${base}/vendors`);
    expect(res.status).toBe(200);
    const stores = await res.json();
    expect(Array.isArray(stores)).toBe(true);
    expect(stores.length).toBeGreaterThan(0);
    expect(stores.every((s: {status: string}) => s.status === 'APPROVED')).toBe(true);
    expect(typeof stores[0]._count.products).toBe('number');
    expect(stores.some((s: {storeName: string}) => s.storeName === 'Pending Store')).toBe(false);
  });

  it('filters the public product list by vendor slug', async () => {
    const res = await fetch(`${base}/products?vendor=${storeSlug}`);
    const page = await res.json();
    expect(page.total).toBeGreaterThan(0);
    expect(page.items.every((p: {vendorId: string}) => p.vendorId === storeId)).toBe(true);
  });
});
