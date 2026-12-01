import {INestApplication, ValidationPipe} from '@nestjs/common';
import {Test} from '@nestjs/testing';
import {Role} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import {AppModule} from '../../src/app.module';
import {PrismaService} from '../../src/prisma/prisma.service';

describe('catalog (e2e)', () => {
  let app: INestApplication;
  let base: string;
  let prisma: PrismaService;
  const stamp = Date.now();
  const password = 'correct-horse-9';
  const vendorEmail = `cat-vendor-${stamp}@example.test`;
  const adminEmail = `cat-admin-${stamp}@example.test`;
  let vendorToken = '';
  let adminToken = '';
  let categoryId = '';
  let productId = '';
  let productSlug = '';

  const post = (path: string, body: unknown, token?: string) =>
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
    const hash = await bcrypt.hash(password, 10);
    await prisma.user.create({data: {email: adminEmail, passwordHash: hash, displayName: 'Cat Admin', role: Role.ADMIN}});
    await prisma.user.create({data: {email: vendorEmail, passwordHash: hash, displayName: 'Cat Vendor', role: Role.VENDOR}});
    await prisma.vendorProfile.create({
      data: {
        user: {connect: {email: vendorEmail}},
        storeName: 'Catalog Store',
        slug: `catalog-store-${stamp}`,
        status: 'APPROVED',
      },
    });
    vendorToken = (await (await post('/auth/login', {email: vendorEmail, password})).json()).token;
    adminToken = (await (await post('/auth/login', {email: adminEmail, password})).json()).token;
  }, 30_000);

  afterAll(async () => {
    await app?.close();
  });

  it('admin creates a category; public can list it', async () => {
    const res = await post('/admin/categories', {slug: `shirts-${stamp}`, nameAr: 'قمصان', nameEn: 'Shirts'}, adminToken);
    expect(res.status).toBe(201);
    categoryId = (await res.json()).id;
    const pub = await fetch(`${base}/categories`);
    expect(pub.status).toBe(200);
    const cats = await pub.json();
    expect(cats.some((c: {id: string}) => c.id === categoryId)).toBe(true);
  });

  it('vendor cannot create categories (403)', async () => {
    const res = await post('/admin/categories', {slug: 'nope', nameAr: 'لا', nameEn: 'No'}, vendorToken);
    expect(res.status).toBe(403);
  });

  it('approved vendor creates a draft product', async () => {
    const res = await post(
      '/vendor/products',
      {
        categoryId,
        titleAr: 'قميص قطني',
        titleEn: 'Cotton Shirt',
        descAr: 'وصف تجريبي',
        descEn: 'Fictional demo description',
        priceCents: 250000,
        stock: 12,
      },
      vendorToken,
    );
    expect(res.status).toBe(201);
    const product = await res.json();
    expect(product.status).toBe('DRAFT');
    expect(product.slug).toMatch(/^cotton-shirt-[a-z0-9]{6}$/);
    productId = product.id;
    productSlug = product.slug;
  });

  it('draft products are invisible on the public storefront', async () => {
    const list = await (await fetch(`${base}/products`)).json();
    expect(list.items.some((p: {id: string}) => p.id === productId)).toBe(false);
    const bySlug = await fetch(`${base}/products/${productSlug}`);
    expect(bySlug.status).toBe(404);
  });

  it('publish makes it visible; search and category filter find it', async () => {
    const pub = await post(`/vendor/products/${productId}/publish`, {}, vendorToken);
    expect((await pub.json()).status).toBe('ACTIVE');
    const list = await (await fetch(`${base}/products?q=cotton`)).json();
    expect(list.items.some((p: {id: string}) => p.id === productId)).toBe(true);
    const filtered = await (await fetch(`${base}/products?category=shirts-${stamp}`)).json();
    expect(filtered.total).toBe(1);
    const bySlug = await fetch(`${base}/products/${productSlug}`);
    expect(bySlug.status).toBe(200);
  });

  it('vendor cannot edit another store product (404, not 403)', async () => {
    const otherEmail = `cat-other-${stamp}@example.test`;
    const hash = await bcrypt.hash(password, 10);
    const other = await prisma.user.create({
      data: {email: otherEmail, passwordHash: hash, displayName: 'Other', role: Role.VENDOR},
    });
    await prisma.vendorProfile.create({
      data: {userId: other.id, storeName: 'Other Store', slug: `other-${stamp}`, status: 'APPROVED'},
    });
    const otherToken = (await (await post('/auth/login', {email: otherEmail, password})).json()).token;
    const res = await fetch(`${base}/vendor/products/${productId}`, {
      method: 'PATCH',
      headers: {'content-type': 'application/json', authorization: `Bearer ${otherToken}`},
      body: JSON.stringify({priceCents: 1}),
    });
    expect(res.status).toBe(404);
  });

  it('pending store cannot create products', async () => {
    const email = `cat-pending-${stamp}@example.test`;
    const reg = await post('/auth/register', {email, password, displayName: 'Pending Vendor'});
    await post('/vendors/apply', {storeName: 'Pending Store'}, (await reg.json()).token);
    const login = await post('/auth/login', {email, password});
    const token = (await login.json()).token;
    const res = await post(
      '/vendor/products',
      {categoryId, titleAr: 'قميص', titleEn: 'Shirt', descAr: '', descEn: '', priceCents: 1, stock: 1},
      token,
    );
    expect(res.status).toBe(403);
  });

  it('archive removes it from the storefront', async () => {
    await post(`/vendor/products/${productId}/archive`, {}, vendorToken);
    const bySlug = await fetch(`${base}/products/${productSlug}`);
    expect(bySlug.status).toBe(404);
  });
});
